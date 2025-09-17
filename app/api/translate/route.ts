import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// 簡單的中英對照表（用作快速查詢和後備）
const TRANSLATION_MAP: Record<string, string> = {
  // 常用詞彙
  '你好': 'Hello',
  '謝謝': 'Thank you',
  '再見': 'Goodbye',
  '早安': 'Good morning',
  '晚安': 'Good night',
  '請': 'Please',
  '對不起': 'Sorry',
  '不客氣': 'You\'re welcome',
  '我': 'I/me',
  '你': 'you',
  '他': 'he/him',
  '她': 'she/her',
  '我們': 'we/us',
  '你們': 'you (plural)',
  '他們': 'they/them',
  '這': 'this',
  '那': 'that',
  '什麼': 'what',
  '哪裡': 'where',
  '誰': 'who',
  '為什麼': 'why',
  '怎麼': 'how',
  '多少': 'how much/many',
  '幾': 'how many',
  '家': 'home/family',
  '學校': 'school',
  '工作': 'work/job',
  '吃': 'eat',
  '喝': 'drink',
  '睡覺': 'sleep',
  '走': 'walk/go',
  '跑': 'run',
  '來': 'come',
  '去': 'go',
  '看': 'look/watch',
  '聽': 'listen',
  '說': 'speak/say',
  '寫': 'write',
  '讀': 'read',
  '買': 'buy',
  '賣': 'sell',
  '錢': 'money',
  '時間': 'time',
  '今天': 'today',
  '明天': 'tomorrow',
  '昨天': 'yesterday',
  '現在': 'now',
  '很': 'very',
  '好': 'good',
  '不好': 'not good',
  '大': 'big',
  '小': 'small',
  '多': 'many/much',
  '少': 'few/little',
  '新': 'new',
  '舊': 'old',
  '快': 'fast',
  '慢': 'slow',
  '高': 'tall/high',
  '矮': 'short/low',
  '長': 'long',
  '短': 'short',
  '熱': 'hot',
  '冷': 'cold',
  '水': 'water',
  '飯': 'rice/meal',
  '麵': 'noodles',
  '茶': 'tea',
  '咖啡': 'coffee',
  '牛奶': 'milk',
  '蘋果': 'apple',
  '香蕉': 'banana',
  '橘子': 'orange',
  '書': 'book',
  '筆': 'pen',
  '桌子': 'table',
  '椅子': 'chair',
  '電腦': 'computer',
  '手機': 'phone',
  '車': 'car',
  '狗': 'dog',
  '貓': 'cat',
  '魚': 'fish',
  '鳥': 'bird'
};

// Translation cache to avoid redundant API calls
const translationCache = new Map<string, string>();

/**
 * Generate AI-powered translation using OpenAI
 */
async function generateAITranslation(textZh: string): Promise<string> {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a professional Chinese-English translator specializing in language learning materials. Provide natural, accurate English translations that are appropriate for language learners. Keep translations concise and clear."
        },
        {
          role: "user",
          content: `Translate this Chinese text to English: "${textZh}"`
        }
      ],
      max_tokens: 100,
      temperature: 0.3,
    });

    const translation = completion.choices[0]?.message?.content?.trim();
    return translation || textZh;
  } catch (error) {
    console.error('OpenAI translation failed:', error);
    throw error;
  }
}

/**
 * Rule-based translation using the dictionary
 */
function translateWithRules(textZh: string): string {
  // 1. Check for direct match
  if (TRANSLATION_MAP[textZh]) {
    return TRANSLATION_MAP[textZh];
  }

  // 2. Try word segmentation translation
  let result = '';
  let i = 0;
  
  while (i < textZh.length) {
    let found = false;
    
    // Try to match from longest word
    for (let len = Math.min(6, textZh.length - i); len >= 1; len--) {
      const substring = textZh.substring(i, i + len);
      if (TRANSLATION_MAP[substring]) {
        if (result) result += ' ';
        result += TRANSLATION_MAP[substring];
        i += len;
        found = true;
        break;
      }
    }
    
    if (!found) {
      // If no match found, keep original character
      if (result) result += ' ';
      result += textZh[i];
      i++;
    }
  }

  return result || textZh;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { textZh } = body;

    if (!textZh || typeof textZh !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid textZh parameter' },
        { status: 400 }
      );
    }

    const cleanText = textZh.trim();
    
    // Check cache first
    if (translationCache.has(cleanText)) {
      return NextResponse.json({
        success: true,
        en: translationCache.get(cleanText),
        source: 'cached'
      });
    }

    let translation = '';
    let source = '';

    // Try rule-based translation first (fast and reliable for common words)
    const ruleTranslation = translateWithRules(cleanText);
    
    // If rule-based translation seems incomplete (contains Chinese characters), try AI
    if (/[\u4e00-\u9fff]/.test(ruleTranslation) && process.env.OPENAI_API_KEY) {
      try {
        translation = await generateAITranslation(cleanText);
        source = 'ai';
      } catch (aiError) {
        console.warn('AI translation failed, using rule-based:', aiError);
        translation = ruleTranslation;
        source = 'rule-based-fallback';
      }
    } else {
      translation = ruleTranslation;
      source = 'rule-based';
    }

    // Cache the result
    translationCache.set(cleanText, translation);

    return NextResponse.json({
      success: true,
      en: translation,
      source
    });

  } catch (error) {
    console.error('Translation API error:', error);
    return NextResponse.json(
      { error: 'Translation failed' },
      { status: 500 }
    );
  }
}
