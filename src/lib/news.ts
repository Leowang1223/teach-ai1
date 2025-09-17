// 新聞話題類型
export interface NewsTopic {
  id: string;
  topic: string;
  shortZh: string;
  enHint: string;
  level: 'A0' | 'A1' | 'A2';
  category: string;
  difficulty: number;
}

// 新聞服務 (占位實現，後續接真實 API)
export class NewsService {
  // 獲取本地話題 (模擬台灣新聞)
  static async getLocalTopics(level: 'A0' | 'A1' | 'A2'): Promise<NewsTopic[]> {
    // 模擬 API 延遲
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const mockTopics: NewsTopic[] = [
      {
        id: 'news-1',
        topic: '台北捷運新路線',
        shortZh: '台北捷運將開通新的路線，讓市民出行更方便。',
        enHint: 'Taipei MRT will open a new line for more convenient travel.',
        level,
        category: '交通',
        difficulty: level === 'A0' ? 1 : level === 'A1' ? 2 : 3
      },
      {
        id: 'news-2',
        topic: '夜市美食節',
        shortZh: '台灣各地夜市舉辦美食節，吸引很多遊客品嚐小吃。',
        enHint: 'Night markets across Taiwan hold food festivals attracting tourists.',
        level,
        category: '美食',
        difficulty: level === 'A0' ? 1 : level === 'A1' ? 2 : 3
      },
      {
        id: 'news-3',
        topic: '颱風警報',
        shortZh: '氣象局發布颱風警報，提醒民眾注意安全。',
        enHint: 'Weather bureau issues typhoon warning for public safety.',
        level,
        category: '天氣',
        difficulty: level === 'A0' ? 1 : level === 'A1' ? 2 : 3
      },
      {
        id: 'news-4',
        topic: '科技展覽',
        shortZh: '台北世貿中心舉辦大型科技展覽，展示最新技術。',
        enHint: 'Taipei World Trade Center hosts large tech exhibition.',
        level,
        category: '科技',
        difficulty: level === 'A0' ? 1 : level === 'A1' ? 2 : 3
      },
      {
        id: 'news-5',
        topic: '櫻花季來臨',
        shortZh: '陽明山櫻花盛開，是賞花的最佳時機。',
        enHint: 'Cherry blossoms bloom at Yangmingshan, perfect for viewing.',
        level,
        category: '旅遊',
        difficulty: level === 'A0' ? 1 : level === 'A1' ? 2 : 3
      }
    ];

    return mockTopics;
  }

  // 將新聞話題轉換為聽選題目
  static convertToListenChoice(topic: NewsTopic): any {
    const wrongOptions = [
      '這是錯誤的選項一',
      '這是錯誤的選項二',
      '這是錯誤的選項三'
    ];

    return {
      id: `lc-news-${topic.id}`,
      level: topic.level,
      type: 'listen-choice',
      prompt: '請選出你聽到的內容',
      sentence: topic.shortZh,
      options: [
        topic.shortZh,
        ...wrongOptions.slice(0, 2)
      ].sort(() => Math.random() - 0.5), // 隨機排序
      correctAnswer: topic.shortZh,
      category: `新聞: ${topic.category}`,
      audioUrl: '' // 使用 TTS
    };
  }

  // 將新聞話題轉換為跟讀內容
  static convertToShadowPhrase(topic: NewsTopic): any {
    return {
      id: `shadow-news-${topic.id}`,
      level: topic.level,
      textZh: topic.shortZh,
      pinyin: this.generatePinyin(topic.shortZh), // 簡化版拼音生成
      enHint: topic.enHint,
      category: `新聞: ${topic.category}`,
      difficulty: topic.difficulty
    };
  }

  // 簡化版拼音生成 (實際應該使用真實的拼音 API)
  private static generatePinyin(text: string): string {
    // 這裡只是占位實現，實際需要使用拼音轉換 API
    const pinyinMap: { [key: string]: string } = {
      '台': 'tái',
      '北': 'běi',
      '捷': 'jié',
      '運': 'yùn',
      '將': 'jiāng',
      '開': 'kāi',
      '通': 'tōng',
      '新': 'xīn',
      '的': 'de',
      '路': 'lù',
      '線': 'xiàn',
      '讓': 'ràng',
      '市': 'shì',
      '民': 'mín',
      '出': 'chū',
      '行': 'xíng',
      '更': 'gèng',
      '方': 'fāng',
      '便': 'biàn'
    };

    return text.split('').map(char => pinyinMap[char] || char).join(' ');
  }
}
