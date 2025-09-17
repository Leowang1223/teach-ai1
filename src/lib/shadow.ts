import type { ShadowScore } from '@/types/content';

// 計算文本相似度
const calculateSimilarity = (expected: string, asr: string): number => {
  if (!expected || !asr) return 0;
  
  // 清理文本
  const cleanExpected = expected.replace(/[\s\u3000-\u303f\uff00-\uffef]/g, '');
  const cleanAsr = asr.replace(/[\s\u3000-\u303f\uff00-\uffef]/g, '');
  
  if (cleanExpected === cleanAsr) return 1;
  
  // 計算 Levenshtein 距離
  const distance = levenshteinDistance(cleanExpected, cleanAsr);
  const maxLength = Math.max(cleanExpected.length, cleanAsr.length);
  
  return maxLength === 0 ? 0 : 1 - (distance / maxLength);
};

// Levenshtein 距離計算
const levenshteinDistance = (str1: string, str2: string): number => {
  const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));

  for (let i = 0; i <= str1.length; i++) {
    matrix[0][i] = i;
  }

  for (let j = 0; j <= str2.length; j++) {
    matrix[j][0] = j;
  }

  for (let j = 1; j <= str2.length; j++) {
    for (let i = 1; i <= str1.length; i++) {
      const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator
      );
    }
  }

  return matrix[str2.length][str1.length];
};

// 字符對比結果
interface CharComparison {
  char: string;
  isCorrect: boolean;
  suggestion?: string;
}

// 跟讀評分主函數
export const scoreText = (expected: string, asr: string): ShadowScore => {
  // 基本相似度計算
  const similarity = calculateSimilarity(expected, asr);
  const score = Math.round(similarity * 100);
  
  // 字符級別對比
  const pronunciation = markPronunciation(expected, asr);
  
  // 生成反饋
  const feedback = generateFeedback(score);
  
  return {
    score,
    asrText: asr,
    expectedText: expected,
    feedback,
    pronunciation
  };
};

// 標記發音錯誤
export const markPronunciation = (expected: string, asr: string): CharComparison[] => {
  const expectedChars = Array.from(expected);
  const asrChars = Array.from(asr);
  const result: CharComparison[] = [];
  
  // 簡單的字符對比邏輯
  const maxLen = Math.max(expectedChars.length, asrChars.length);
  
  for (let i = 0; i < maxLen; i++) {
    const expectedChar = expectedChars[i];
    const asrChar = asrChars[i];
    
    if (!expectedChar) {
      // ASR 多出的字符
      continue;
    }
    
    const isCorrect = expectedChar === asrChar;
    const comparison: CharComparison = {
      char: expectedChar,
      isCorrect,
    };
    
    if (!isCorrect && asrChar) {
      comparison.suggestion = `應該是「${expectedChar}」，您說成了「${asrChar}」`;
    } else if (!isCorrect && !asrChar) {
      comparison.suggestion = `缺少「${expectedChar}」`;
    }
    
    result.push(comparison);
  }
  
  return result;
};

// 生成評分反饋
export const generateFeedback = (score: number): string => {
  if (score >= 85) {
    return '很棒！發音非常標準！';
  } else if (score >= 60) {
    return '不錯！繼續練習會更好！';
  } else {
    return '加油！多聽多練習！';
  }
};

// 獲取需要重讀的字符
export const getSuggestionsText = (pronunciation: CharComparison[]): string => {
  const incorrectChars = pronunciation
    .filter(p => !p.isCorrect)
    .map(p => p.char);
    
  if (incorrectChars.length === 0) {
    return '';
  }
  
  return `建議重讀：${incorrectChars.join('、')}`;
};

// 轉換中文為拼音（簡化版本）
export const toPinyin = (text: string): string => {
  // 簡化的拼音對照表（實際項目可使用專業拼音庫）
  const pinyinMap: Record<string, string> = {
    '你': 'nǐ',
    '好': 'hǎo',
    '謝': 'xiè',
    '謝謝': 'xiè xiè',
    '我': 'wǒ',
    '是': 'shì',
    '學': 'xué',
    '生': 'shēng',
    '今': 'jīn',
    '天': 'tiān',
    '氣': 'qì',
    '很': 'hěn',
    '喜': 'xǐ',
    '歡': 'huān',
    '中': 'zhōng',
    '文': 'wén',
    '請': 'qǐng',
    '問': 'wèn',
    '這': 'zhè',
    '個': 'gè',
    '多': 'duō',
    '少': 'shǎo',
    '錢': 'qián',
    '想': 'xiǎng',
    '要': 'yào',
    '一': 'yī',
    '杯': 'bēi',
    '咖': 'kā',
    '啡': 'fēi',
    '不': 'bù',
    '客': 'kè',
    '對': 'duì',
    '起': 'qǐ',
    '沒': 'méi',
    '關': 'guān',
    '係': 'xì'
  };
  
  // 先嘗試整句匹配
  if (pinyinMap[text]) {
    return pinyinMap[text];
  }
  
  // 逐字轉換
  return Array.from(text)
    .map(char => pinyinMap[char] || char)
    .join(' ');
};
