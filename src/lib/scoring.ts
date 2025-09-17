// 文本比對與跟讀評分功能

/**
 * 計算 Levenshtein 距離
 */
function levenshteinDistance(str1: string, str2: string): number {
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
        matrix[j][i - 1] + 1, // deletion
        matrix[j - 1][i] + 1, // insertion
        matrix[j - 1][i - 1] + indicator // substitution
      );
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * 文本差異標記
 */
export interface CharDiff {
  char: string;
  ok: boolean;
}

/**
 * 評分結果
 */
export interface ScoreResult {
  score: number;
  diffs: CharDiff[];
}

/**
 * 文本比對評分
 * @param expected 期望的文本
 * @param asr 語音識別結果
 * @returns 評分結果 (0-100 分) 和字符差異
 */
export const scoreText = (expected: string, asr: string): ScoreResult => {
  // 清理文本，移除空格和標點符號
  const cleanExpected = expected.replace(/[\s\u3000-\u303f\uff00-\uffef]/g, '');
  const cleanAsr = asr.replace(/[\s\u3000-\u303f\uff00-\uffef]/g, '');

  if (cleanExpected.length === 0) {
    return { score: 0, diffs: [] };
  }

  const distance = levenshteinDistance(cleanExpected, cleanAsr);
  const maxLength = Math.max(cleanExpected.length, cleanAsr.length);
  
  // 計算相似度分數 (0-100)
  const similarity = maxLength === 0 ? 100 : Math.max(0, (1 - distance / maxLength) * 100);
  const score = Math.round(similarity);

  // 生成字符差異標記
  const diffs: CharDiff[] = [];
  const expectedChars = Array.from(cleanExpected);
  const asrChars = Array.from(cleanAsr);

  // 簡化的差異標記算法
  for (let i = 0; i < Math.max(expectedChars.length, asrChars.length); i++) {
    const expectedChar = expectedChars[i];
    const asrChar = asrChars[i];

    if (expectedChar) {
      diffs.push({
        char: expectedChar,
        ok: expectedChar === asrChar
      });
    }
  }

  return { score, diffs };
};

/**
 * 音調標記結果
 */
export interface ToneMark {
  syllable: string;
  expected: string;
  actual: string;
  correct: boolean;
}

/**
 * 拼音發音標記 (簡化版)
 * @param expectedPinyin 期望的拼音
 * @param asrPinyin 識別的拼音 (目前簡化為中文字符)
 * @returns 音節對比結果
 */
export const markPronunciation = (expectedPinyin: string, asrPinyin: string): ToneMark[] => {
  // 這是一個簡化版本，實際實現需要更複雜的拼音處理
  const expectedSyllables = expectedPinyin.split(' ').filter(s => s.length > 0);
  const asrSyllables = asrPinyin.split(' ').filter(s => s.length > 0);

  const marks: ToneMark[] = [];

  for (let i = 0; i < Math.max(expectedSyllables.length, asrSyllables.length); i++) {
    const expected = expectedSyllables[i] || '';
    const actual = asrSyllables[i] || '';

    marks.push({
      syllable: `syllable-${i}`,
      expected,
      actual,
      correct: expected === actual
    });
  }

  return marks;
};

/**
 * 評估發音準確度 (簡化版)
 * @param expected 期望文本
 * @param asr 識別文本
 * @returns 發音準確度分數 (0-100)
 */
export const scorePronunciation = (expected: string, asr: string): number => {
  const result = scoreText(expected, asr);
  
  // 可以在這裡加入更多發音特定的評分邏輯
  // 例如聲調、音節結構等
  
  return result.score;
};
