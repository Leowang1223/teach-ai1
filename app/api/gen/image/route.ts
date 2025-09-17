import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import OpenAI from 'openai';

// 初始化 OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 圖片 Prompt 樣板函式
function buildImagePrompt(text: string): string {
  return `Clean flat illustration, single subject, minimal background, high contrast, icon-like clarity, topic: ${text}, no text overlay, solid background`;
}

// 圖片生成選項
interface ImageGenerationOptions {
  prompt: string;
  width?: number;
  height?: number;
  style?: 'illustration' | 'realistic' | 'cartoon';
  quality?: 'standard' | 'hd';
}

// AI 圖片生成（優先使用 DALL-E，回退到 placeholder）
async function generateImage(options: ImageGenerationOptions): Promise<{
  imageUrl: string;
  filename: string;
}> {
  try {
    // 檢查是否有 API 金鑰
    if (!process.env.OPENAI_API_KEY) {
      console.log('⚠️  無 OpenAI API 金鑰，使用 placeholder 模式');
      return await generatePlaceholder(options);
    }

    console.log('🎨 調用 DALL-E 生成圖片');
    console.log('提示詞:', options.prompt);
    
    // 調用 DALL-E API
    const response = await openai.images.generate({
      model: process.env.OPENAI_IMAGE_MODEL || "dall-e-3",
      prompt: options.prompt,
      size: "1024x1024", // DALL-E 3 支援的尺寸
      quality: options.quality || "standard",
      n: 1,
    });

    const imageUrl = response.data[0].url;
    if (!imageUrl) {
      throw new Error('DALL-E 未返回圖片 URL');
    }

    // 下載並儲存圖片
    const timestamp = Date.now();
    const cleanPrompt = options.prompt
      .replace(/[^a-zA-Z0-9\s]/g, '') // 移除特殊字符
      .replace(/\s+/g, '_') // 空格替換為底線
      .toLowerCase()
      .substring(0, 30); // 限制長度
    
    const filename = `dalle_${cleanPrompt}_${timestamp}.png`;
    
    try {
      const imageResponse = await fetch(imageUrl);
      if (imageResponse.ok) {
        const buffer = await imageResponse.arrayBuffer();
        const imagePath = path.join(process.cwd(), 'public', 'gen', 'images', filename);
        
        // 確保目錄存在
        const dir = path.dirname(imagePath);
        await fs.mkdir(dir, { recursive: true });
        
        // 儲存圖片
        await fs.writeFile(imagePath, Buffer.from(buffer));
        
        console.log(`✅ DALL-E 圖片儲存: ${filename}`);
        
        return {
          imageUrl: `/gen/images/${filename}`,
          filename
        };
      }
    } catch (saveError) {
      console.warn('儲存 DALL-E 圖片失敗，使用線上 URL:', saveError);
    }
    
    // 如果儲存失敗，直接返回 DALL-E 的線上 URL
    return {
      imageUrl: imageUrl,
      filename: `dalle_online_${timestamp}.png`
    };

  } catch (error) {
    console.error('DALL-E API 調用失敗:', error);
    
    // 回退到 placeholder
    console.log('🔄 回退到 placeholder 模式');
    return await generatePlaceholder(options);
  }
}

// Placeholder 圖片生成（開發/回退用）
async function generatePlaceholder(options: ImageGenerationOptions): Promise<{
  imageUrl: string;
  filename: string;
}> {
  console.log('🖼️  生成 placeholder 圖片 (開發階段)');
  console.log('提示詞:', options.prompt);
  
  // 模擬延遲
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // 生成文件名
  const timestamp = Date.now();
  const cleanPrompt = options.prompt
    .replace(/[^a-zA-Z0-9\s]/g, '') // 移除特殊字符
    .replace(/\s+/g, '_') // 空格替換為底線
    .toLowerCase()
    .substring(0, 30); // 限制長度
  
  const filename = `placeholder_${cleanPrompt}_${timestamp}.png`;
  
  // 使用 placeholder 圖片服務
  const width = options.width || 400;
  const height = options.height || 400;
  const placeholderUrl = `https://via.placeholder.com/${width}x${height}/e3f2fd/6a1b9a?text=${encodeURIComponent(options.prompt.substring(0, 20))}`;
  
  // 下載 placeholder 圖片並儲存（可選）
  try {
    const response = await fetch(placeholderUrl);
    if (response.ok) {
      const buffer = await response.arrayBuffer();
      const imagePath = path.join(process.cwd(), 'public', 'gen', 'images', filename);
      
      // 確保目錄存在
      const dir = path.dirname(imagePath);
      await fs.mkdir(dir, { recursive: true });
      
      // 儲存圖片
      await fs.writeFile(imagePath, Buffer.from(buffer));
      
      console.log(`✅ Placeholder 圖片儲存: ${filename}`);
      
      return {
        imageUrl: `/gen/images/${filename}`,
        filename
      };
    }
  } catch (error) {
    console.warn('下載 placeholder 圖片失敗:', error);
  }
  
  // 回傳線上 placeholder URL
  return {
    imageUrl: placeholderUrl,
    filename: `placeholder_online_${timestamp}.png`
  };
}

// 批次生成圖片
async function generateBatchImages(prompts: string[]): Promise<{
  [prompt: string]: { imageUrl: string; filename: string; }
}> {
  const results: { [prompt: string]: { imageUrl: string; filename: string; } } = {};
  
  console.log(`🎨 開始批次生成 ${prompts.length} 張圖片`);
  
  // 並行生成（限制並發數避免 API 限制）
  const batchSize = 3;
  for (let i = 0; i < prompts.length; i += batchSize) {
    const batch = prompts.slice(i, i + batchSize);
    
    const promises = batch.map(async (prompt) => {
      try {
        const result = await generateImage({
          prompt,
          width: 400,
          height: 400,
          style: 'illustration',
          quality: 'standard'
        });
        results[prompt] = result;
        console.log(`✅ 圖片生成完成: ${prompt.substring(0, 30)}...`);
      } catch (error) {
        console.error(`❌ 圖片生成失敗: ${prompt}`, error);
        // 使用預設圖片
        results[prompt] = {
          imageUrl: 'https://via.placeholder.com/400x400/f5f5f5/999999?text=Error',
          filename: 'error.png'
        };
      }
    });
    
    await Promise.all(promises);
  }
  
  console.log(`🎉 批次圖片生成完成: ${Object.keys(results).length}/${prompts.length}`);
  
  return results;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    if (!body.prompts || !Array.isArray(body.prompts)) {
      return NextResponse.json(
        { error: '需要提供 prompts 陣列' },
        { status: 400 }
      );
    }
    
    const { prompts } = body as { prompts: string[] };
    
    if (prompts.length === 0) {
      return NextResponse.json(
        { error: 'prompts 陣列不能為空' },
        { status: 400 }
      );
    }
    
    if (prompts.length > 20) {
      return NextResponse.json(
        { error: '單次最多生成 20 張圖片' },
        { status: 400 }
      );
    }
    
    console.log(`🖼️  收到圖片生成請求: ${prompts.length} 個提示詞`);
    
    // 批次生成圖片
    const results = await generateBatchImages(prompts);
    
    // 統計結果
    const successCount = Object.values(results).filter(r => !r.imageUrl.includes('Error')).length;
    const errorCount = prompts.length - successCount;
    
    console.log(`📊 圖片生成統計: 成功 ${successCount}, 失敗 ${errorCount}`);
    
    return NextResponse.json({
      success: true,
      total: prompts.length,
      generated: successCount,
      failed: errorCount,
      results
    });
    
  } catch (error) {
    console.error('圖片生成 API 錯誤:', error);
    return NextResponse.json(
      { error: '圖片生成失敗', details: error instanceof Error ? error.message : '未知錯誤' },
      { status: 500 }
    );
  }
}

// 單張圖片生成 API
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    
    if (!prompt) {
      return NextResponse.json(
        { error: '需要提供 prompt 參數' },
        { status: 400 }
      );
    }
    
    console.log(`🖼️  單張圖片生成: ${prompt}`);
    
    const result = await generateImage({
      prompt,
      width: 400,
      height: 400,
      style: 'illustration'
    });
    
    return NextResponse.json({
      success: true,
      ...result
    });
    
  } catch (error) {
    console.error('單張圖片生成錯誤:', error);
    return NextResponse.json(
      { error: '圖片生成失敗', details: error instanceof Error ? error.message : '未知錯誤' },
      { status: 500 }
    );
  }
}
