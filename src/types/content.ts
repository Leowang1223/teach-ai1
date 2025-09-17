// 選項型別
export type Choice = {
  id: string;
  text: string;
  audioUrl?: string;
  imageUrl?: string;
};

// 使用者等級
export type UserLevel = 'A0' | 'A1' | 'A2';

// 使用者偏好設定
export type Preferences = {
  dailyTargetMinutes: number;
  dailyMinutes: number; // 每日學習時長設定 (5/10/20分鐘)
  soundEnabled: boolean;
  notificationsEnabled: boolean;
};

// 圖配題的配對項目
export type MatchPair = {
  imageId: string;
  imageUrl: string;
  correctText: string;
  options: string[];
};

// 圖配題型別
export type MatchPicQuestion = {
  id: string;
  level: 'A0' | 'A1' | 'A2';
  type: 'match-pic';
  prompt: string;
  pairs: MatchPair[];
};

// 語序題型別
export type WordOrderQuestion = {
  id: string;
  level: 'A0' | 'A1' | 'A2';
  type: 'word-order';
  prompt: string;
  sentence: string;
  words: string[];
  answer: string[];
  audioUrl?: string;
  enHint?: string;
};

// 聽選題型別
export type ListenChoiceQuestion = {
  id: string;
  level: 'A0' | 'A1' | 'A2';
  type: 'listen-choice';
  prompt: string;
  sentence: string;
  options: string[];
  correctAnswer: string;
  audioUrl?: string;
};

// 跟讀短句型別
export type ShadowPhrase = {
  id: string;
  level: 'A0' | 'A1' | 'A2';
  textZh: string;     // 中文句子
  pinyin: string;     // 完整拼音（含聲調，空白分詞）
  enHint: string;     // 英文提示
  difficulty?: number; // 1-3 難度等級
  category?: string;
};

// 跟讀評分結果
export type ShadowScore = {
  score: number; // 0-100
  asrText: string;
  expectedText: string;
  feedback: string;
  pronunciation?: {
    char: string;
    isCorrect: boolean;
    suggestion?: string;
  }[];
};

// 題目型別
export type QAItem = {
  id: string;
  question: string;
  answer: string;
  choices?: Choice[];
  hint?: string;
  explanation?: string;
  audioUrl?: string;
  imageUrl?: string;
  level: 'A0' | 'A1' | 'A2';
  category?: string;
  tags?: string[];
};

// 分級測驗題目
export type PlacementQuestion = {
  id: string;
  level: string;
  type: string;
  prompt: string;
  content?: string;  // 實際要播放的內容
  options: Choice[];
  answer: string[];
  audioUrl?: string;
};

// 陰影跟讀題目
export type ShadowQuestion = {
  id: string;
  audioUrl: string;
  text: string;
  level: 'A0' | 'A1' | 'A2';
  category?: string;
  tags?: string[];
};

// 錯題型別
export type WrongItem = {
  id: string;
  type: 'qa' | 'shadow' | 'match-pic' | 'word-order' | 'listen-choice';
  level: 'A0' | 'A1' | 'A2';
  questionType?: 'match-pic' | 'word-order' | 'listen-choice' | 'shadow';
  prompt: string;
  userAnswer: string[] | string;
  correctAnswer: string[] | string;
  timestamp: number;
  score?: number; // for shadow practice
  asrText?: string; // for shadow practice
};

// 練習會話狀態
export type PracticeSession = {
  sessionId: string;
  type: 'match-pic' | 'word-order' | 'listen-choice';
  level: 'A0' | 'A1' | 'A2';
  currentQuestionIndex: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  startTime: number;
  endTime?: number;
  wrongItems: WrongItem[];
};

// 內容分類型別
export type ContentCategory = {
  id: string;
  name: string;
  description?: string;
  level: 'A0' | 'A1' | 'A2';
  qaItems: QAItem[];
  shadowQuestions: ShadowQuestion[];
};

// 學習進度
export type LearningProgress = {
  userId?: string;
  level: 'A0' | 'A1' | 'A2';
  completedQAs: string[];
  completedShadows: string[];
  totalPracticeTime: number; // 總練習時間（秒）
  lastPracticeTime: number; // 最後練習時間戳
  wrongItems: WrongItem[];
  streakDays: number; // 連續練習天數
};
