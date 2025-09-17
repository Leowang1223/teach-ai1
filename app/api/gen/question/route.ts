import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import type { UserLevel } from '@/types/content';
import type { QuestionType, GenerationOptions } from '@/lib/content-registry';

// 初始化 OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 系統提示詞
const SYSTEM_PROMPT = `你是一個嚴謹的華語第二語言出題助手。產生 JSON，必須符合提供的 TypeScript 型別，且每題語言等級符合 CEFR 類比：A0(詞語/固定搭配)、A1(簡短句)、A2(基礎日常對話)。`;

// LLM 出題指令模板
const PROMPT_TEMPLATES = {
  'match-pic': (level: UserLevel, count: number, topic?: string) => `請針對 level=${level}、type=match-pic、count=${count}、topic=${topic || '日常生活'} 產生題目。
- 每個 options 需給 text，並提供 imagePrompt（中文或英文簡述圖像，單一主體、簡單場景、適合 256~512px）。
- 僅輸出 JSON：{ "items": [...] }，不得包含任何說明文字。

JSON 格式：
{
  "items": [
    {
      "id": "mp_${level.toLowerCase()}_001",
      "level": "${level}",
      "type": "match-pic",
      "prompt": "將圖片與正確的中文詞語配對",
      "pairs": [
        {
          "imageId": "img_apple",
          "imageUrl": "",
          "correctText": "蘋果",
          "options": ["蘋果", "香蕉", "橘子", "梨子"],
          "meta": {
            "imagePrompt": "red apple on white background, simple illustration"
          }
        }
      ]
    }
  ]
}`,

  'word-order': (level: UserLevel, count: number, topic?: string) => `請針對 level=${level}、type=word-order、count=${count}、topic=${topic || '日常對話'} 產生題目。
- 給定正確語序 answer（詞塊順序），words 為被打亂的詞塊。
- 僅輸出 JSON：{ "items": [...] }，不得包含任何說明文字。

JSON 格式：
{
  "items": [
    {
      "id": "wo_${level.toLowerCase()}_001",
      "level": "${level}",
      "type": "word-order",
      "prompt": "請排成正確語序",
      "sentence": "我是學生",
      "words": ["學生", "我", "是"],
      "answer": ["我", "是", "學生"],
      "audioUrl": "",
      "enHint": "I am a student"
    }
  ]
}`,

  'listen-choice': (level: UserLevel, count: number, topic?: string) => `請針對 level=${level}、type=listen-choice、count=${count}、topic=${topic || '日常對話'} 產生題目。
- 提供 3~4 個選項，correctAnswer 單選。
- 僅輸出 JSON：{ "items": [...] }，不得包含任何說明文字。

JSON 格式：
{
  "items": [
    {
      "id": "lc_${level.toLowerCase()}_001",
      "level": "${level}",
      "type": "listen-choice",
      "prompt": "請選出你聽到的內容",
      "sentence": "你好嗎？",
      "options": ["你好嗎？", "你在哪裡？", "你叫什麼名字？"],
      "correctAnswer": "你好嗎？",
      "audioUrl": "",
      "category": "問候語"
    }
  ]
}`,

  'shadow-daily': (level: UserLevel, count: number, topic?: string) => `請針對 level=${level}、type=shadow-daily、count=${count}、topic=${topic || '日常生活'} 產生題目。
- 回傳 textZh、pinyin（含聲調如「nǐ hǎo」）、enHint。
- 僅輸出 JSON：{ "items": [...] }，不得包含任何說明文字。

JSON 格式：
{
  "items": [
    {
      "id": "sd_${level.toLowerCase()}_001",
      "level": "${level}",
      "textZh": "你好",
      "pinyin": "nǐ hǎo",
      "enHint": "hello",
      "category": "問候語",
      "difficulty": 1
    }
  ]
}`,

  'shadow-situational': (level: UserLevel, count: number, topic?: string) => `請針對 level=${level}、type=shadow-situational、count=${count}、topic=${topic || '日常情境對話'} 產生題目。
- 回傳 textZh、pinyin（含聲調如「nǐ hǎo」）、enHint。
- 僅輸出 JSON：{ "items": [...] }，不得包含任何說明文字。

JSON 格式：
{
  "items": [
    {
      "id": "ss_${level.toLowerCase()}_001",
      "level": "${level}",
      "textZh": "請問洗手間在哪裡？",
      "pinyin": "qǐng wèn xǐ shǒu jiān zài nǎ lǐ？",
      "enHint": "Where is the restroom?",
      "category": "問路",
      "difficulty": 2
    }
  ]
}`
};

// 調用 LLM 生成題目
async function callLLM(prompt: string): Promise<any> {
  try {
    // 檢查是否有 API 金鑰
    if (!process.env.OPENAI_API_KEY) {
      console.log('⚠️  無 OpenAI API 金鑰，使用模擬模式');
      return await simulateResponse(prompt);
    }

    console.log('🤖 調用 OpenAI API 生成題目');
    
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: parseFloat(process.env.OPENAI_TEMPERATURE || "0.7"),
      max_tokens: parseInt(process.env.OPENAI_MAX_TOKENS || "2000"),
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error('OpenAI 回應為空');
    }

    // 嘗試解析 JSON
    try {
      return JSON.parse(content);
    } catch (parseError) {
      console.error('JSON 解析失敗:', content);
      throw new Error('OpenAI 回應格式錯誤');
    }

  } catch (error) {
    console.error('OpenAI API 調用失敗:', error);
    
    // 回退到模擬模式
    console.log('🔄 回退到模擬模式');
    return await simulateResponse(prompt);
  }
}

// 模擬 LLM 回應（開發/回退用）
async function simulateResponse(prompt: string): Promise<any> {
  console.log('🤖 模擬 LLM 調用 (開發階段)');
  
  await new Promise(resolve => setTimeout(resolve, 1000)); // 模擬延遲
  
  // 根據提示詞類型返回不同的模擬資料
  if (prompt.includes('match-pic')) {
    return {
      items: [
        {
          id: `mp_mock_${Date.now()}`,
          level: "A0",
          type: "match-pic",
          prompt: "將圖片與正確的中文詞語配對",
          pairs: [
            {
              imageId: "img_apple",
              imageUrl: "",
              correctText: "蘋果",
              options: ["蘋果", "香蕉", "橘子", "梨子"],
              meta: {
                imagePrompt: "red apple on white background, simple illustration"
              }
            },
            {
              imageId: "img_cat",
              imageUrl: "",
              correctText: "貓",
              options: ["貓", "狗", "鳥", "魚"],
              meta: {
                imagePrompt: "cute cat sitting, simple illustration"
              }
            }
          ]
        }
      ]
    };
  } else if (prompt.includes('word-order')) {
    return {
      items: [
        {
          id: `wo_mock_${Date.now()}`,
          level: "A0",
          type: "word-order",
          prompt: "請排成正確語序",
          sentence: "我喜歡學中文",
          words: ["中文", "喜歡", "我", "學"],
          answer: ["我", "喜歡", "學", "中文"],
          audioUrl: "",
          enHint: "I like learning Chinese"
        }
      ]
    };
  } else if (prompt.includes('listen-choice')) {
    return {
      items: [
        {
          id: `lc_mock_${Date.now()}`,
          level: "A0",
          type: "listen-choice",
          prompt: "請選出你聽到的內容",
          sentence: "今天天氣很好",
          options: ["今天天氣很好", "今天很熱", "明天會下雨"],
          correctAnswer: "今天天氣很好",
          audioUrl: "",
          category: "天氣"
        }
      ]
    };
  } else if (prompt.includes('shadow-daily')) {
    return {
      items: [
        {
          id: `sd_mock_${Date.now()}`,
          level: "A0",
          textZh: "早安",
          pinyin: "zǎo ān",
          enHint: "good morning",
          category: "問候語",
          difficulty: 1
        }
      ]
    };
  } else {
    return {
      items: [
        {
          id: `ss_mock_${Date.now()}`,
          level: "A0",
          textZh: "請幫我結帳",
          pinyin: "qǐng bāng wǒ jié zhàng",
          enHint: "Please help me check out",
          category: "購物",
          difficulty: 2
        }
      ]
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as GenerationOptions;
    const { level, type, count, topic } = body;

    // 驗證輸入
    if (!level || !type || !count) {
      return NextResponse.json(
        { error: '缺少必要參數: level, type, count' },
        { status: 400 }
      );
    }

    if (!['A0', 'A1', 'A2'].includes(level)) {
      return NextResponse.json(
        { error: '無效的等級，必須是 A0, A1, A2' },
        { status: 400 }
      );
    }

    if (!PROMPT_TEMPLATES[type]) {
      return NextResponse.json(
        { error: '不支援的題目類型' },
        { status: 400 }
      );
    }

    console.log(`🚀 開始生成題目: ${level}/${type} x${count}`);

    // 生成提示詞
    const prompt = PROMPT_TEMPLATES[type](level, count, topic);
    
    // 調用 LLM
    const result = await callLLM(prompt);

    console.log(`✅ 題目生成完成: ${result.items?.length || 0} 題`);

    return NextResponse.json(result);

  } catch (error) {
    console.error('生成題目 API 錯誤:', error);
    return NextResponse.json(
      { error: '生成題目失敗', details: error instanceof Error ? error.message : '未知錯誤' },
      { status: 500 }
    );
  }
}
