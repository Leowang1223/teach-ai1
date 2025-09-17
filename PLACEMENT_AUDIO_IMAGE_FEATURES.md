# 分班測驗語音和圖片功能增強

## 功能概述

為分班測驗頁面 (`/placement`) 添加了完整的語音播放和圖片顯示功能，讓學習體驗更加豐富。

## 新增功能

### 1. 題目語音播放
- **題目語音按鈕**: 每道題目都有 "🔊 播放題目" 按鈕
- **智能音頻支持**: 
  - 優先使用題目的 `audioUrl`（預錄音頻）
  - 回退到 TTS（Text-to-Speech）語音合成
- **音頻狀態指示**: 顯示是否有預錄音頻文件

### 2. 選項語音播放
- **選項語音按鈕**: 每個選項都有 🔊 按鈕
- **多選題**: 選項文字右側有語音播放按鈕
- **語序題**: 每個詞語都有語音播放按鈕，包括已選和可選狀態

### 3. 圖片顯示增強
- **圖片預覽**: 選項中的圖片會顯示實際圖像
- **錯誤處理**: 圖片載入失敗時顯示 "圖片" 佔位文字
- **響應式設計**: 圖片尺寸 16x16 (64px)，適合選項布局

### 4. 停止播放功能
- **自動停止**: 播放新音頻時會自動停止當前播放
- **全局控制**: 使用 `stopAllTTS()` 函數統一管理

## 技術實現

### 音頻處理
```typescript
// 播放題目語音
const playQuestionAudio = async (text: string, audioUrl?: string) => {
  stopAllTTS();
  try {
    if (audioUrl) {
      // 優先使用音頻文件
      const audio = new Audio(audioUrl);
      await audio.play();
    } else {
      // 回退到 TTS
      await ttsPlayZh(text);
    }
  } catch (error) {
    // 雙重錯誤處理
    await ttsPlayZh(text);
  }
};
```

### 圖片處理
```typescript
<img 
  src={option.imageUrl} 
  alt={option.text}
  className="w-full h-full object-cover"
  onError={(e) => {
    e.currentTarget.style.display = 'none';
    const nextEl = e.currentTarget.nextElementSibling as HTMLElement;
    if (nextEl) nextEl.style.display = 'flex';
  }}
/>
```

## 數據結構更新

### 測驗題目數據
```json
{
  "id": "placement_005",
  "level": "A1",
  "type": "word-order",
  "prompt": "請排列正確的詞序：",
  "audioUrl": "/audio/jintian_tianqi_hen_hao.mp3",
  "options": [
    {
      "id": "word_011",
      "text": "今天",
      "audioUrl": "/audio/jintian.mp3"
    },
    {
      "id": "word_012", 
      "text": "天氣",
      "audioUrl": "/audio/tianqi.mp3"
    }
  ]
}
```

### 圖片題目數據
```json
{
  "id": "placement_007",
  "type": "match-pic",
  "options": [
    {
      "id": "desc_001_1",
      "text": "他們正在商店購物",
      "imageUrl": "/images/shopping.jpg",
      "audioUrl": "/audio/shopping.mp3"
    }
  ]
}
```

## 用戶體驗改進

### 視覺改進
- 🔊 語音按鈕統一設計
- 圖片與文字良好對齊
- 語音按鈕懸停效果
- 答題後的語音按鈕禁用

### 交互改進
- 點擊選項不會觸發語音播放
- 語音按鈕獨立點擊區域
- 防止事件冒泡 (`e.stopPropagation()`)

### 無障礙支持
- 圖片 alt 文字
- 按鈕禁用狀態
- 鍵盤可訪問性

## 測試建議

1. **音頻測試**
   - 測試有 audioUrl 的題目
   - 測試沒有 audioUrl 的題目（TTS 回退）
   - 測試音頻播放錯誤處理

2. **圖片測試**
   - 測試有效圖片 URL
   - 測試無效圖片 URL（錯誤處理）
   - 測試沒有圖片的選項

3. **互動測試**
   - 多選題語音播放
   - 語序題語音播放
   - 答題後語音按鈕狀態

## 後續擴展

### 可能的增強功能
1. **語音控制**: 語音識別答題
2. **語音回饋**: 答對/答錯時的語音提示
3. **語音速度調節**: 讓用戶調整 TTS 語速
4. **圖片生成**: 使用 AI 為沒有圖片的題目生成圖片
5. **語音進度**: 顯示音頻播放進度條

### 性能優化
1. **音頻預載入**: 預載入常用音頻文件
2. **圖片懶載入**: 按需載入圖片
3. **緩存策略**: 緩存 TTS 語音結果

## 檔案修改清單

### 主要修改
- `app/placement/page.tsx`: 添加語音和圖片功能
- `src/content/placement-A0-A2.json`: 增強測驗數據

### 相關檔案
- `src/lib/audio.ts`: 語音播放函數
- `src/types/content.ts`: 類型定義（已支援）

## 總結

通過這次更新，分班測驗變得更加互動和豐富：

✅ **語音功能**: 完整的題目和選項語音播放  
✅ **圖片功能**: 圖片顯示和錯誤處理  
✅ **用戶體驗**: 直觀的按鈕設計和交互  
✅ **錯誤處理**: 完善的音頻和圖片錯誤回退  
✅ **性能**: 優化的音頻控制和防止重複播放  

這些功能讓測驗更適合語言學習，特別是對聽力和視覺學習者都很友好。
