import type { UserLevel, MatchPicQuestion, WordOrderQuestion, ListenChoiceQuestion, ShadowPhrase } from '@/types/content';
import { generateVocabularyImage } from '@/lib/images';

// 重新 export UserLevel 讓其他文件可以使用
export type { UserLevel } from '@/types/content';

// 題庫類型
export type QuestionType = 'match-pic' | 'word-order' | 'listen-choice' | 'shadow-daily' | 'shadow-situational';

// 生成選項
export interface GenerationOptions {
  level: UserLevel;
  type: QuestionType;
  count: number;
  topic?: string;
}

// 庫存檢查選項
export interface StockOptions {
  level: UserLevel;
  type: QuestionType;
  minCount: number;
}

// 批次獲取選項
export interface BatchOptions {
  level: UserLevel;
  type: QuestionType;
  batchSize: number;
}

// 題目聯合類型
export type QAItem = MatchPicQuestion | WordOrderQuestion | ListenChoiceQuestion;
export type ContentItem = QAItem | ShadowPhrase;

// 題庫註冊表類別
export class ContentRegistry {
  private static cache = new Map<string, ContentItem[]>();

  /**
   * 生成快取鍵
   */
  private static getCacheKey(level: UserLevel, type: QuestionType): string {
    return `${level}-${type}`;
  }

  /**
   * 從 API 讀取現有題庫
   */
  private static async readExisting(level: UserLevel, type: QuestionType): Promise<ContentItem[]> {
    const cacheKey = this.getCacheKey(level, type);
    
    // 檢查快取
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    try {
      const response = await fetch('/api/content/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ level, type }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const { items } = await response.json();
      
      // 快取結果
      this.cache.set(cacheKey, items);
      return items;
    } catch (error) {
      // API 失敗，返回空陣列
      console.log(`題庫讀取失敗: ${level}/${type}, 返回空陣列`);
      return [];
    }
  }

  /**
   * 保存題庫到 API
   */
  private static async saveToFile(level: UserLevel, type: QuestionType, items: ContentItem[]): Promise<void> {
    try {
      const response = await fetch('/api/content/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ level, type, items }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      
      // 更新快取
      const cacheKey = this.getCacheKey(level, type);
      this.cache.set(cacheKey, items);
      
      console.log(`題庫已保存: ${level}/${type} (${items.length} 題)`);
    } catch (error) {
      console.error(`保存題庫失敗: ${level}/${type}`, error);
      throw error;
    }
  }

  /**
   * 合併新題目到現有題庫（去重）
   */
  private static mergeItems(existing: ContentItem[], newItems: ContentItem[]): ContentItem[] {
    const existingIds = new Set(existing.map(item => item.id));
    const uniqueNewItems = newItems.filter(item => !existingIds.has(item.id));
    
    return [...existing, ...uniqueNewItems];
  }

  /**
   * 呼叫生成 API 產生新題目
   */
  private static async generateQuestions(options: GenerationOptions): Promise<ContentItem[]> {
    try {
      const response = await fetch('/api/gen/question', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options),
      });

      if (!response.ok) {
        throw new Error(`生成題目失敗: ${response.status} ${response.statusText}`);
      }

      const { items } = await response.json();
      return items;
    } catch (error) {
      console.error('生成題目 API 調用失敗:', error);
      throw error;
    }
  }

  /**
   * 為需要圖片的題目生成圖片
   */
  private static async generateImages(items: ContentItem[]): Promise<ContentItem[]> {
    const updatedItems = [...items];

    for (let i = 0; i < updatedItems.length; i++) {
      const item = updatedItems[i];
      
      // 處理 match-pic 類型的圖片生成
      if ('type' in item && item.type === 'match-pic') {
        const matchPicItem = item as MatchPicQuestion;
        
        for (let j = 0; j < matchPicItem.pairs.length; j++) {
          const pair = matchPicItem.pairs[j];
          
          // 檢查是否需要生成圖片
          if (!pair.imageUrl && (pair as any).meta?.imagePrompt) {
            try {
              const response = await fetch('/api/gen/image', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  prompt: (pair as any).meta.imagePrompt,
                  fileNameHint: `${item.id}-${pair.imageId}`
                }),
              });

              if (response.ok) {
                const { imageUrl } = await response.json();
                pair.imageUrl = imageUrl;
                
                // 清理 meta 資訊
                delete (pair as any).meta;
              }
            } catch (error) {
              console.error(`生成圖片失敗: ${item.id}-${pair.imageId}`, error);
            }
          }
        }
      }
    }

    return updatedItems;
  }

  /**
   * 確保內容項目都有對應圖片
   */
  static async ensureImages(items: ContentItem[]): Promise<ContentItem[]> {
    const needsImages: MatchPicQuestion[] = [];
    const concurrentLimit = 3; // 同時最多生成3張圖片
    
    // 找出需要圖片的項目
    for (const item of items) {
      if ('type' in item && item.type === 'match-pic') {
        const matchPicItem = item as MatchPicQuestion;
        const needsGeneration = matchPicItem.pairs.some(pair => !pair.imageUrl);
        if (needsGeneration) {
          needsImages.push(matchPicItem);
        }
      }
    }

    if (needsImages.length === 0) {
      return items;
    }

    console.log(`正在為 ${needsImages.length} 個項目生成圖片...`);

    // 處理每個需要圖片的項目
    const updatedItems = [...items];
    
    for (const item of needsImages) {
      const itemIndex = updatedItems.findIndex(i => i.id === item.id);
      if (itemIndex === -1) continue;
      
      const updatedItem = { ...item };
      const imageTasks: Promise<void>[] = [];

      // 為每個缺少圖片的pair生成圖片
      for (let pairIndex = 0; pairIndex < updatedItem.pairs.length; pairIndex++) {
        const pair = updatedItem.pairs[pairIndex];
        
        if (!pair.imageUrl) {
          const task = (async () => {
            try {
              // 使用 correctText 作為中文詞彙來生成圖片
              const result = await generateVocabularyImage(pair.correctText);
              if (result.success && result.imageUrl) {
                updatedItem.pairs[pairIndex] = {
                  ...pair,
                  imageUrl: result.imageUrl
                };
              }
            } catch (error) {
              console.error(`為詞彙 ${pair.correctText} 生成圖片失敗:`, error);
            }
          })();
          
          imageTasks.push(task);
        }
      }

      // 分批執行圖片生成任務以控制並發
      const batches: Promise<void>[][] = [];
      for (let i = 0; i < imageTasks.length; i += concurrentLimit) {
        batches.push(imageTasks.slice(i, i + concurrentLimit));
      }

      for (const batch of batches) {
        await Promise.all(batch);
        
        // 批次間稍作延遲避免API過載
        if (batches.indexOf(batch) < batches.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      // 更新項目
      updatedItems[itemIndex] = updatedItem;
    }

    return updatedItems;
  }

  /**
   * 確保題庫庫存充足
   */
  static async ensureStock(options: StockOptions): Promise<void> {
    const { level, type, minCount } = options;
    
    try {
      // 讀取現有題庫
      const existing = await this.readExisting(level, type);
      
      if (existing.length >= minCount) {
        console.log(`題庫庫存充足: ${level}/${type} (${existing.length}/${minCount})`);
        return;
      }

      const needed = minCount - existing.length;
      console.log(`題庫庫存不足: ${level}/${type} (${existing.length}/${minCount})，需生成 ${needed} 題`);
      
      // 生成新題目
      const newItems = await this.generateQuestions({
        level,
        type,
        count: needed,
      });

      // 生成圖片（如果需要）
      const itemsWithImages = await this.ensureImages(newItems);
      
      // 合併並保存
      const merged = this.mergeItems(existing, itemsWithImages);
      await this.saveToFile(level, type, merged);
      
      console.log(`題庫補貨完成: ${level}/${type} (新增 ${itemsWithImages.length} 題)`);
    } catch (error) {
      console.error(`題庫補貨失敗: ${level}/${type}`, error);
      throw error;
    }
  }

  /**
   * 獲取一批題目
   */
  static async getBatch(options: BatchOptions): Promise<ContentItem[]> {
    const { level, type, batchSize } = options;
    
    try {
      // 先確保庫存充足
      await this.ensureStock({
        level,
        type,
        minCount: Math.max(batchSize * 2, 16) // 確保至少有雙倍批次大小的庫存
      });

      // 讀取題庫
      const items = await this.readExisting(level, type);
      
      if (items.length === 0) {
        throw new Error(`無法獲取題目: ${level}/${type}`);
      }

      // 隨機打亂並取批次
      const shuffled = [...items].sort(() => Math.random() - 0.5);
      const batch = shuffled.slice(0, batchSize);
      
      // 確保批次中的項目都有圖片
      const batchWithImages = await this.ensureImages(batch);
      
      console.log(`獲取題目批次: ${level}/${type} (${batchWithImages.length}/${batchSize})`);
      return batchWithImages;
    } catch (error) {
      console.error(`獲取題目批次失敗: ${level}/${type}`, error);
      throw error;
    }
  }

  /**
   * 手動新增題目到題庫
   */
  static async addItems(level: UserLevel, type: QuestionType, newItems: ContentItem[]): Promise<void> {
    try {
      const existing = await this.readExisting(level, type);
      const merged = this.mergeItems(existing, newItems);
      await this.saveToFile(level, type, merged);
      
      console.log(`手動新增題目: ${level}/${type} (新增 ${newItems.length} 題)`);
    } catch (error) {
      console.error(`手動新增題目失敗: ${level}/${type}`, error);
      throw error;
    }
  }

  /**
   * 清空快取
   */
  static clearCache(): void {
    this.cache.clear();
    console.log('題庫快取已清空');
  }

  /**
   * 獲取題庫統計資訊
   */
  static async getStats(): Promise<Record<string, { level: UserLevel; type: QuestionType; count: number }[]>> {
    const stats: Record<string, { level: UserLevel; type: QuestionType; count: number }[]> = {};
    
    const levels: UserLevel[] = ['A0', 'A1', 'A2'];
    const types: QuestionType[] = ['match-pic', 'word-order', 'listen-choice', 'shadow-daily', 'shadow-situational'];
    
    for (const level of levels) {
      stats[level] = [];
      for (const type of types) {
        try {
          const items = await this.readExisting(level, type);
          stats[level].push({ level, type, count: items.length });
        } catch (error) {
          stats[level].push({ level, type, count: 0 });
        }
      }
    }
    
    return stats;
  }

  /**
   * 公開方法：獲取現有題庫內容
   */
  static async getExisting(level: UserLevel, type: QuestionType): Promise<ContentItem[]> {
    return this.readExisting(level, type);
  }

  /**
   * 公開方法：更新題庫內容
   */
  static async updateItems(level: UserLevel, type: QuestionType, items: ContentItem[]): Promise<void> {
    return this.saveToFile(level, type, items);
  }
}

// 圖片補貨系統
const inflight = new Map<string, Promise<string>>();

/**
 * 確保選項有圖片，缺圖即生圖
 */
export async function ensureImageForOption(opt: {imageUrl?: string; text?: string; meta?: any}): Promise<string> {
  if (opt.imageUrl) return opt.imageUrl;
  
  const prompt = opt?.meta?.imagePrompt || `Clean flat icon for "${opt.text}"`;
  if (inflight.has(prompt)) return inflight.get(prompt)!;

  const p = fetch('/api/gen/image', {
    method: 'POST', 
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ 
      prompt, 
      fileNameHint: (opt.text || 'zh') 
    })
  })
  .then(async r => {
    if (!r.ok) throw new Error('image api ' + r.status);
    const j = await r.json();
    return j.imageUrl as string;
  })
  .finally(() => inflight.delete(prompt));

  inflight.set(prompt, p);
  return p;
}

/**
 * 批量補充圖片
 */
export async function ensureImagesForItems(items: ContentItem[]): Promise<void> {
  const promises: Promise<void>[] = [];
  
  for (const item of items) {
    // 使用類型保護確保類型安全
    if ('type' in item) {
      // 處理 match-pic 題目的 pairs
      if (item.type === 'match-pic' && 'pairs' in item) {
        const matchPicItem = item as MatchPicQuestion;
        for (const pair of matchPicItem.pairs) {
          if (!pair.imageUrl && pair.correctText) {
            promises.push(
              ensureImageForOption({ text: pair.correctText, imageUrl: pair.imageUrl }).then(url => {
                pair.imageUrl = url;
              }).catch(err => {
                console.warn(`Failed to generate image for "${pair.correctText}":`, err);
              })
            );
          }
        }
      }
      
      // Note: ListenChoiceQuestion.options is string[], no images needed
      // 圖片補貨主要針對 match-pic 類型
    }
  }
  
  await Promise.allSettled(promises);
}

/**
 * 為現有題庫補充缺失的圖片
 */
export async function backfillImages(level: UserLevel, type: QuestionType): Promise<void> {
  try {
    const items = await ContentRegistry.getExisting(level, type);
    await ensureImagesForItems(items);
    await ContentRegistry.updateItems(level, type, items);
    console.log(`圖片補填完成: ${level}/${type}`);
  } catch (error) {
    console.error(`圖片補填失敗: ${level}/${type}`, error);
  }
}
