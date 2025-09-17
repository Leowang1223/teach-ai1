# 分班測驗音頻和答題邏輯修正

## 修正內容

### 1. 音頻播放內容修正 ✅

**問題**: 音頻播放的是題目標題而不是實際內容
**解決方案**: 
- 在測驗數據中添加 `content` 字段來存儲實際要播放的內容
- 修改音頻播放邏輯，優先播放 `content`，回退到 `prompt`

**修改示例**:
```json
{
  "id": "placement_005",
  "type": "word-order",
  "prompt": "請排列正確的詞序：",  // 題目標題
  "content": "今天天氣很好",        // 實際內容 - 這個會被播放
  "audioUrl": "/audio/jintian_tianqi_hen_hao.mp3"
}
```

### 2. 語序題答錯邏輯修正 ✅

**問題**: 答錯時直接顯示正確答案，沒有先顯示錯誤
**解決方案**:
- 答錯時先顯示用戶的錯誤答案
- 提供"查看正確答案"按鈕
- 點擊後才顯示正確答案
- 正確答案區域提供語音播放功能

**流程**:
1. 用戶答錯 → 顯示紅色錯誤提示和用戶答案
2. 用戶點擊"查看正確答案" → 顯示綠色正確答案區域
3. 正確答案區域有語音播放按鈕

## 技術實現

### 音頻播放邏輯
```typescript
const playQuestionAudio = async (question: PlacementQuestion) => {
  stopAllTTS();
  try {
    // 優先播放實際內容，而不是題目標題
    const textToPlay = question.content || question.prompt;
    
    if (question.audioUrl) {
      const audio = new Audio(question.audioUrl);
      await audio.play();
    } else {
      await ttsPlayZh(textToPlay);
    }
  } catch (error) {
    // 錯誤處理...
  }
};
```

### 語序題答案顯示邏輯
```typescript
{hasAnswered && (
  <div className="space-y-3">
    {!isCorrect ? (
      <>
        {/* 先顯示錯誤 */}
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-red-800 font-medium mb-2">❌ 答錯了</div>
          <div className="text-red-700 text-sm">
            你的答案: {selectedOrder.map(id => getWordText(id)).join('')}
          </div>
        </div>
        
        {/* 顯示正確答案按鈕 */}
        {!showCorrectAnswer && (
          <button onClick={() => setShowCorrectAnswer(true)}>
            查看正確答案
          </button>
        )}
        
        {/* 正確答案 */}
        {showCorrectAnswer && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            {/* 正確答案內容和語音按鈕 */}
          </div>
        )}
      </>
    ) : (
      /* 答對了的顯示 */
    )}
  </div>
)}
```

## 測驗數據更新

### 已更新的題目:
1. **placement_001** (match-pic): `content: "你好"`
2. **placement_002** (word-order): `content: "我是學生"`
3. **placement_003** (listen-choice): `content: "謝謝"`
4. **placement_004** (match-pic): `content: "看書"`
5. **placement_005** (word-order): `content: "今天天氣很好"`

### 類型定義更新:
```typescript
export type PlacementQuestion = {
  id: string;
  level: string;
  type: string;
  prompt: string;
  content?: string;  // 新增：實際要播放的內容
  options: Choice[];
  answer: string[];
  audioUrl?: string;
};
```

## 用戶體驗改進

### 音頻播放改進
- ✅ 播放真實內容而非題目標題
- ✅ 顯示實際播放的內容文字
- ✅ 音頻文件存在時優先播放，回退到 TTS
- ✅ 統一的錯誤處理機制

### 語序題交互改進
- ✅ 答錯時先顯示錯誤，再提供查看正確答案選項
- ✅ 正確答案區域有專門的語音播放按鈕
- ✅ 視覺上清楚區分錯誤答案和正確答案
- ✅ 答對時直接顯示成功提示

### 界面優化
- ✅ 語序題有專門的答案顯示區域
- ✅ 非語序題保持原有的簡單提示
- ✅ 顏色編碼：紅色表示錯誤，綠色表示正確，藍色表示進行中

## 測試建議

### 音頻播放測試
1. 測試有 `content` 字段的題目 → 應播放 content 內容
2. 測試沒有 `content` 字段的題目 → 應播放 prompt 內容
3. 測試音頻文件播放和 TTS 回退

### 語序題答錯流程測試
1. 故意答錯語序題 → 應先顯示紅色錯誤提示
2. 點擊"查看正確答案" → 應顯示綠色正確答案區域
3. 點擊正確答案的語音按鈕 → 應播放正確的完整句子

### 語序題答對流程測試
1. 正確回答語序題 → 應直接顯示綠色成功提示

## 檔案修改清單

### 主要修改
- `src/content/placement-A0-A2.json`: 添加 content 字段
- `src/types/content.ts`: 更新 PlacementQuestion 類型
- `app/placement/page.tsx`: 修改音頻播放邏輯和語序題答案顯示

### 修改統計
- 添加了 5 個題目的 `content` 字段
- 修改了 1 個類型定義
- 增強了語序題組件的答案顯示邏輯
- 改進了音頻播放函數的參數和邏輯

## 總結

通過這次修正：

✅ **音頻播放正確性**: 現在播放的是題目實際內容而不是提示文字  
✅ **答錯流程改進**: 語序題答錯時會先顯示錯誤，用戶主動查看正確答案  
✅ **用戶體驗提升**: 更清晰的答題反饋和更好的學習流程  
✅ **代碼結構優化**: 更好的數據結構和組件邏輯分離  

這些改進讓分班測驗的學習體驗更加符合教學邏輯和用戶期望。
