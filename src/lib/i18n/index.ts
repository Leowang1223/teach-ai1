import { useState, useEffect } from 'react';

// 引入語言資源
import enTranslations from './locales/en.json';
import zhTranslations from './locales/zh.json';

export type Locale = 'en' | 'zh';

// 語言資源映射
const translations = {
  en: enTranslations,
  zh: zhTranslations,
} as const;

// 本地存儲key
const LOCALE_STORAGE_KEY = 'chinese-app-locale';

// 獲取保存的語言設定，預設為中文
function getSavedLocale(): Locale {
  if (typeof window === 'undefined') return 'zh';
  
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    return (saved === 'en' || saved === 'zh') ? saved : 'zh';
  } catch {
    return 'zh';
  }
}

// 保存語言設定
function saveLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // 忽略存儲錯誤
  }
}

// 翻譯函數
function translate(locale: Locale, key: string, params?: Record<string, string | number>): string {
  const keys = key.split('.');
  let value: any = translations[locale];
  
  // 遞歸查找翻譯
  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      // 如果找不到翻譯，回退到英文
      let fallback: any = translations.en;
      for (const fallbackKey of keys) {
        if (fallback && typeof fallback === 'object' && fallbackKey in fallback) {
          fallback = fallback[fallbackKey];
        } else {
          // 如果英文也找不到，返回key本身
          return key;
        }
      }
      value = fallback;
      break;
    }
  }
  
  if (typeof value !== 'string') {
    return key;
  }
  
  // 處理參數替換
  if (params) {
    let result = value;
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      result = result.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(paramValue));
    });
    return result;
  }
  
  return value;
}

// 獲取當前語言的翻譯函數
export function useTranslation() {
  const [locale, setLocaleState] = useState<Locale>('zh');
  
  useEffect(() => {
    setLocaleState(getSavedLocale());
  }, []);
  
  const t = (key: string, params?: Record<string, string | number>): string => {
    return translate(locale, key, params);
  };
  
  return { t, locale };
}

// 直接獲取翻譯函數（無狀態）
export function getT(locale: Locale = 'en') {
  return (key: string, params?: Record<string, string | number>): string => {
    return translate(locale, key, params);
  };
}

// 語言切換鉤子
export function useLocale() {
  const [locale, setLocaleState] = useState<Locale>('zh');
  
  useEffect(() => {
    setLocaleState(getSavedLocale());
  }, []);
  
  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    saveLocale(newLocale);
  };
  
  const toggleLocale = () => {
    const newLocale = locale === 'en' ? 'zh' : 'en';
    setLocale(newLocale);
  };
  
  return {
    locale,
    setLocale,
    toggleLocale,
    isEnglish: locale === 'en',
    isChinese: locale === 'zh',
  };
}

// 語言選項
export const LOCALE_OPTIONS = [
  { value: 'zh' as const, label: '中文', emoji: '🇨🇳' },
  { value: 'en' as const, label: 'English', emoji: '🇺🇸' },
];

// 類型定義，用於類型安全的翻譯key
export type TranslationKey = 
  | 'nav.home'
  | 'nav.practice'
  | 'nav.progress'
  | 'nav.wrong'
  | 'nav.settings'
  | 'practice.title'
  | 'practice.description'
  | 'practice.matchPic'
  | 'practice.matchPicDesc'
  | 'practice.listenChoice'
  | 'practice.listenChoiceDesc'
  | 'practice.wordOrder'
  | 'practice.wordOrderDesc'
  | 'practice.shadowReading'
  | 'practice.shadowReadingDesc'
  | 'practice.newsSmallTalk'
  | 'practice.newsSmallTalkDesc'
  | 'practice.guided'
  | 'practice.guidedDesc'
  | 'session.sessionConductor'
  | 'session.practiceSession'
  | 'session.timeRemaining'
  | 'session.currentActivity'
  | 'session.progress'
  | 'session.completed'
  | 'session.sessionComplete'
  | 'session.goodJob'
  | 'session.backToHome'
  | 'session.nextActivity'
  | 'session.skipActivity'
  | 'question.loading'
  | 'question.question'
  | 'question.of'
  | 'question.submit'
  | 'question.next'
  | 'question.finish'
  | 'question.correct'
  | 'question.incorrect'
  | 'question.tryAgain'
  | 'question.showAnswer'
  | 'question.playAudio'
  | 'question.hint'
  | 'question.getHint'
  | 'result.practiceComplete'
  | 'result.yourScore'
  | 'result.correctAnswers'
  | 'result.outOf'
  | 'result.excellent'
  | 'result.good'
  | 'result.needsPractice'
  | 'result.reviewWrong'
  | 'result.practiceAgain'
  | 'result.backToMenu'
  | 'audio.audioNotWorking'
  | 'audio.tryUnlocking'
  | 'audio.unlock'
  | 'audio.audioUnlocked'
  | 'audio.audioFailed'
  | 'audio.noAudio'
  | 'settings.title'
  | 'settings.language'
  | 'settings.chineseUI'
  | 'settings.englishUI'
  | 'settings.audio'
  | 'settings.ttsEngine'
  | 'settings.webSpeech'
  | 'settings.piperTTS'
  | 'settings.auto'
  | 'settings.volume'
  | 'settings.speed'
  | 'settings.practice'
  | 'settings.showPinyin'
  | 'settings.showHints'
  | 'settings.difficulty'
  | 'common.cancel'
  | 'common.confirm'
  | 'common.save'
  | 'common.close'
  | 'common.back'
  | 'common.retry'
  | 'common.skip'
  | 'common.continue'
  | 'common.start'
  | 'common.stop'
  | 'common.pause'
  | 'common.play'
  | 'common.yes'
  | 'common.no'
  | 'level.A0'
  | 'level.A1'
  | 'level.A2'
  | 'level.selectLevel'
  | 'level.levelDescription.A0'
  | 'level.levelDescription.A1'
  | 'level.levelDescription.A2'
  | 'error.loadingFailed'
  | 'error.networkError'
  | 'error.audioError'
  | 'error.tryAgain'
  | 'error.somethingWrong';
