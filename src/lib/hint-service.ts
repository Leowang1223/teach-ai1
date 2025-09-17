'use client';
import { pinyin } from 'pinyin-pro';

export type Hint = { en: string; pinyin: string; source: 'item' | 'phrasebook' | 'api' | 'fallback' };
const cache = new Map<string, Hint>();

export async function getHintForText(textZh: string, item?: any): Promise<Hint> {
  if (cache.has(textZh)) return cache.get(textZh)!;

  let en = item?.enHint?.trim();
  let py = item?.pinyin?.trim();

  // 1) 已有 item 提示
  if (en && py) {
    const h = { en, pinyin: py, source: 'item' as const };
    cache.set(textZh, h);
    return h;
  }

  // 2) 本地字典保底
  if (!en) {
    try {
      const dict = (await import('@/content/phrasebook.en-zh.json')).default as Record<string, string>;
      en = dict[textZh];
      if (en) {
        const h = { en, pinyin: py ?? toPinyin(textZh), source: 'phrasebook' as const };
        cache.set(textZh, h);
        return h;
      }
    } catch (error) {
      console.warn('Failed to load phrasebook:', error);
    }
  }

  // 3) API 翻譯（mock 可）
  if (!en) {
    try {
      const r = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ textZh })
      });
      if (r.ok) {
        const data = await r.json();
        en = data.en;
      }
    } catch (error) {
      console.warn('Translation API failed:', error);
    }
  }

  // 4) 兜底處理
  if (!en) en = '(translation unavailable)';
  if (!py) py = toPinyin(textZh);

  const h = {
    en,
    pinyin: py,
    source: en === '(translation unavailable)' ? 'fallback' : (item?.enHint ? 'item' : 'api')
  } as const;

  cache.set(textZh, h);
  return h;
}

function toPinyin(zh: string): string {
  return pinyin(zh, { toneType: 'symbol', type: 'array' }).join(' ');
}

// 清除快取函數
export function clearHintCache(): void {
  cache.clear();
}

// 預載提示函數
export async function preloadHints(texts: string[]): Promise<void> {
  const promises = texts.map(text => getHintForText(text));
  await Promise.allSettled(promises);
}

// 保持向後兼容的舊 API
export async function getHintForItem(item: any): Promise<Hint> {
  const textZh = getChineseText(item);
  if (!textZh) {
    throw new Error('No Chinese text found in item');
  }
  
  const hint = await getHintForText(textZh, item);
  return {
    ...hint,
    source: hint.source === 'item' ? 'content' : 
            hint.source === 'fallback' ? 'generated' : hint.source
  } as Hint;
}

function getChineseText(item: any): string {
  return item?.text || item?.title || item?.content || item?.question || '';
}
