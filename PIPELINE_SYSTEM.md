# Pipeline 一條龍學習系統

## 🎯 系統概覽

成功創建了一套完整的 Pipeline 學習系統，取代原有的「自行挑選練習」模式，提供引導式的學習體驗。

### 核心流程
```
/placement → /pipeline/prepare → /pipeline/run → /pipeline/end
```

## 📁 新增檔案

### 1. 核心邏輯檔案
- **`/src/lib/plan.ts`** - 練習計畫生成器
- **`/src/lib/flow-runner.ts`** - Pipeline 流程控制器

### 2. 頁面檔案
- **`/app/pipeline/prepare/page.tsx`** - 選擇練習時間 (5/10/15分鐘)
- **`/app/pipeline/run/page.tsx`** - 主要練習執行頁面
- **`/app/pipeline/end/page.tsx`** - 完成頁面

### 3. 修改檔案
- **`/src/store/session.ts`** - 擴充 Pipeline 狀態管理
- **`/src/lib/i18n/locales/en.json`** - 新增英文翻譯
- **`/src/lib/i18n/index.ts`** - 新增 `getT()` 函數
- **`/app/page.tsx`** - 新增 Guided Practice 入口

## 🔧 技術實現

### 練習計畫生成 (`plan.ts`)
```typescript
// 時間分配策略
const MODULE_SPEC = {
  'match-pic':     { avgSec: 18, weight: 0.35 },  // 最易
  'listen-choice': { avgSec: 20, weight: 0.30 },
  'word-order':    { avgSec: 32, weight: 0.20 },
  'shadow':        { avgSec: 40, weight: 0.15 }   // 最難
};

// 根據等級調整題數
if (level==='A0') { steps[0].count += 1; steps[1].count += 1; }
if (level==='A2') { steps[2].count += 1; steps[3].count += 1; }
```

### 流程控制 (`flow-runner.ts`)
```typescript
// 軟停止機制：時間到了不強制終止，讓用戶完成當前題
export function shouldSoftStop(s: FlowState): boolean {
  const elapsed = Date.now() - s.startedAt;
  return elapsed >= s.plan.totalMs;
}

// 配額檢查：每個類型的題目是否已達上限
export function stepQuotaReached(s: FlowState): boolean {
  const step = currentStep(s);
  return (s.served[step.type] || 0) >= step.count;
}
```

### 狀態管理擴充
```typescript
// Session Store 新增 Pipeline 模式
interface SessionState {
  mode: 'pipeline' | 'free';
  pipelinePlan: PipelinePlan | null;
  flow: FlowState | null;
}

// Pipeline 方法
startPipeline(minutes: 5|10|15);  // 開始 Pipeline
markServed(type: StepType);       // 記錄已完成題目
gotoNext(): 'CONTINUE'|'END';     // 進入下一步驟
resetPipeline();                  // 重置狀態
```

## 🎨 用戶體驗設計

### 1. 準備頁面 (`/pipeline/prepare`)
- **簡潔設計**: 只有 3 個大按鈕 (5/10/15分鐘)
- **清楚說明**: "Easy → hard. Time decides how many items you'll get."
- **英文界面**: 符合全站英文 UI 要求

### 2. 練習頁面 (`/pipeline/run`)
- **進度顯示**: "Step n/N" 而非倒數計時
- **題型輪換**: 按易→難自動切換
- **智能停止**: 配額達到或時間到達軟停止條件

### 3. 完成頁面 (`/pipeline/end`)
- **成就感**: "Great job!" 配成功圖標
- **後續選擇**: Local News 或 Exit
- **狀態清理**: 保留錯題記錄，清除 Pipeline 狀態

## 📊 練習題型順序

### 按難度排列 (易→難)
1. **match-pic** (18秒/題, 35%權重) - 圖片配對
2. **listen-choice** (20秒/題, 30%權重) - 聽力選擇  
3. **word-order** (32秒/題, 20%權重) - 語序排列
4. **shadow** (40秒/題, 15%權重) - 跟讀練習

### 等級調整
- **A0 學生**: 增加 match-pic 和 listen-choice 題數
- **A2 學生**: 增加 word-order 和 shadow 題數

## 🌐 國際化支持

### 英文 UI，中文題幹
```json
{
  "pipeline.title": "Guided practice",
  "pipeline.subtitle": "Easy → hard. Time decides how many items you'll get.",
  "pipeline.choose.time": "Choose your practice time",
  "pipeline.minutes.5": "5 min",
  "pipeline.end.title": "Great job!",
  "pipeline.end.localnews": "Local news small talk"
}
```

### 翻譯功能 (`getT()`)
```typescript
// 直接獲取翻譯函數（無狀態）
export function getT(locale: Locale = 'en') {
  return (key: string, params?: Record<string, string | number>): string => {
    return translate(locale, key, params);
  };
}
```

## 🚀 核心優勢

### 1. 無倒數壓力
- 時間只用於「估算題數」
- 到時間不強制停止，讓用戶完成當前題
- 30秒寬容期處理超時

### 2. 智能題型切換
- 系統自動按難度推進
- 無需用戶選擇，減少決策疲勞
- 確保全面練習各種技能

### 3. 靈活時間配置
- 5/10/15分鐘三種選擇
- 根據時間自動計算題數
- 適應不同學習場景

### 4. 平滑整合
- 不破壞既有功能
- 保持原有練習組件
- 錯題記錄系統延續

## 🔄 使用流程

### 完整學習路徑
1. **分班測驗** (`/placement`) → 確定等級
2. **準備階段** (`/pipeline/prepare`) → 選擇時間
3. **練習執行** (`/pipeline/run`) → 系統引導練習
4. **結束選擇** (`/pipeline/end`) → 繼續 News 或退出

### 練習內部流程
```typescript
// 每答完一題
markServed(stepType);

if (stepQuotaReached()) {
  const result = gotoNext();
  if (result === 'END') route('/pipeline/end');
} else if (shouldSoftStop()) {
  route('/pipeline/end');  // 軟停止
} else {
  loadNextItem();  // 繼續當前步驟
}
```

## 📈 未來擴展點

### 1. 內容整合
- ContentRegistry 自動補題 (`/api/gen/question`)
- 圖片自動生成 (`/api/gen/image`)
- 題幹點擊翻譯+拼音顯示

### 2. 學習分析
- 各題型完成速度統計
- 錯誤率分析
- 個性化難度調整

### 3. 社交功能
- 學習進度分享
- 同伴競賽模式
- 成就系統

## ✅ 測試建議

### 功能測試
1. **流程完整性**: /placement → /pipeline/prepare → /pipeline/run → /pipeline/end
2. **時間配置**: 5/10/15分鐘的題數生成是否正確
3. **軟停止**: 時間到達後是否正確處理當前題
4. **組件整合**: 各練習組件是否正常工作

### 用戶體驗測試  
1. **英文界面**: 是否符合全英文 UI 要求
2. **進度顯示**: Step n/N 是否清晰
3. **流暢度**: 題型切換是否自然
4. **完成感**: 結束頁面是否有成就感

## 🎉 總結

成功實現了一套完整的 Pipeline 學習系統：

✅ **流程設計**: 一條龍學習路徑  
✅ **技術架構**: 模組化、可擴展  
✅ **用戶體驗**: 英文 UI、無壓力學習  
✅ **智能控制**: 時間估算、軟停止機制  
✅ **平滑整合**: 不破壞既有功能  

這套系統將傳統的「選擇式練習」轉變為「引導式學習」，提供更好的學習體驗和更高的學習效率。
