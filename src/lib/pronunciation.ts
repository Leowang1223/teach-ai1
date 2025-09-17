// 基本發音相關類型和功能
export interface PronunciationScore {
  score: number;
  feedback: string;
}

export interface PronunciationDiff {
  expected: string;
  actual: string;
  score: number;
}

// 基本發音評分功能
export function scorePronunciation(expected: string, actual: string): PronunciationScore {
  // 簡化的發音評分邏輯
  const similarity = calculateSimilarity(expected, actual);
  return {
    score: similarity * 100,
    feedback: similarity > 0.8 ? '發音很好！' : similarity > 0.6 ? '還不錯，可以更好' : '需要多練習'
  };
}

// 計算字符串相似度
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1;
  if (str1.length === 0 || str2.length === 0) return 0;
  
  // 簡化的相似度計算
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1;
  
  return (longer.length - editDistance(longer, shorter)) / longer.length;
}

// 計算編輯距離
function editDistance(str1: string, str2: string): number {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}
