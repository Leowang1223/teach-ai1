# AI中文學習平台

這是一個基於Next.js + TypeScript + Tailwind的AI中文學習平台，提供分班測驗和多種練習模式。

## 專案結構

```
ai-chinese-teach/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # 根佈局
│   ├── page.tsx                 # 首頁
│   ├── placement/               # 分班小測驗
│   │   └── page.tsx
│   ├── practice/                # 練習模式
│   │   ├── page.tsx            # 練習首頁
│   │   ├── match-pic/          # 圖配練習
│   │   ├── word-order/         # 語序練習
│   │   └── listen-choice/      # 聽辨練習
│   ├── shadow/                  # 生活短句跟讀
│   ├── shadow-talk/             # 對話跟讀
│   ├── review/                  # 錯題回顧
│   └── settings/                # 設定
├── src/
│   ├── types/
│   │   └── content.ts           # 型別定義
│   ├── store/
│   │   └── session.ts           # 全域狀態管理
│   ├── lib/
│   │   ├── audio.ts             # 音訊處理
│   │   └── scoring.ts           # 評分系統
│   ├── content/
│   │   └── placement-A0-A2.json # 分班測驗題庫
│   └── globals.css              # 全域樣式
└── package.json
```

## 功能特色

### 🎯 分班測驗 (`/placement`)
- **5分鐘快速測驗**：10題混合題型，自動計時
- **進度追蹤**：實時進度條和倒數計時器
- **即時反饋**：答錯立即顯示，但不中斷流程
- **智能分級**：
  - A0 (<60分): 基礎入門
  - A1 (60-84分): 初級程度  
  - A2 (≥85分): 初中級程度
- **錯題收集**：自動收集錯題到 `wrongBank`
- **狀態持久化**：重載頁面不丟失進度 (通過 URL query)

### 📚 練習模式 (`/practice`)
- **圖配練習** (`match-pic`): 看圖選擇正確中文
- **語序練習** (`word-order`): 拖拽排列正確詞序
- **聽辨練習** (`listen-choice`): 聽音頻選擇答案

### 🗣️ 跟讀練習
- **生活短句跟讀** (`/shadow`): 日常用語練習
- **對話跟讀** (`/shadow-talk`): 情境對話練習

### 📊 學習管理
- **錯題回顧** (`/review`): 本回合錯題統一回顧
- **學習設定** (`/settings`): 每日練習時長等偏好

## 技術實作

### 全域狀態管理
使用簡化版狀態管理，包含：
- `level`: 使用者等級 (A0/A1/A2)
- `preferences`: 偏好設定
- `wrongBank`: 錯題暫存
- `sessionId`: 回合標識

### 評分系統
- **文本比對**: 使用 Levenshtein 距離算法
- **發音評分**: 基於 Web Speech API (可擴展)
- **字符級差異標記**: 逐字標示正確性

### 音訊處理
- **TTS播放**: Piper TTS (高品質神經網絡語音合成)
- **錄音功能**: MediaRecorder API
- **語音識別**: Web Speech API (含降級處理)

## 啟動專案

```bash
# 安裝依賴
npm install

# 啟動開發服務器
npm run dev

# 建置生產版本
npm run build
```

## 使用流程

1. **首次使用**: 進行5分鐘分班測驗
2. **獲得等級**: 系統自動判定 A0/A1/A2 等級
3. **選擇練習**: 根據等級推薦適合的練習內容
4. **錯題回顧**: 每回合結束後可回顧錯題
5. **進度追蹤**: 系統記錄學習偏好和進度

## 驗收要點

✅ **分班測驗功能**:
- 5分鐘計時器正常運作
- 進度條實時更新
- 答錯即時提示但不阻斷流程
- 計分正確 (A0<60, A1:60-84, A2≥85)
- 錯題正確加入 wrongBank
- 重載頁面狀態不丟失

✅ **技術要求**:
- TypeScript 編譯通過
- 所有路由可正常訪問
- 型別定義完整
- 狀態管理運作正常

## 後續擴展

- 接入真實 ASR 服務 (如 Azure Speech、百度語音等)
- 增加更多題型和內容
- 實作用戶認證和進度持久化
- 添加學習統計和分析功能

## 🐛 快速排錯清單

### TTS 沒聲音
1. **檢查 TTS 服務**: 進入 `/debug` → Test TTS
   - 若失敗，頁面點一下再按（瀏覽器需要用戶交互才能播放音頻）
2. **檢查網絡**: Network 面板看 `/api/tts/piper` 是否返回 200 並且 `Content-Type: audio/wav`
3. **降級測試**: 使用「Force WebSpeech」測試瀏覽器內建 TTS
   - 能播放說明是 Piper/權限/環境問題
   - 不能播放說明是瀏覽器不支持

### Session Runner 排序跑不完/不跳段
1. **檢查計時器**: 開啟 `/practice/session`，觀察剩餘秒數是否正常倒數
2. **檢查切換邏輯**: 剩餘時間為 0 時是否自動調用 `nextSegment()`
3. **檢查路由**: 確認 `(window as any).Router` 在頁面載入時已註冊
   - 或改為在 store 內用 Router 參考注入

### 英譯/拼音不完整
1. **測試提示服務**: `/debug` → Test Hint
2. **檢查字典文件**: 確認 `/src/content/phrasebook.en-zh.json` 存在
3. **檢查翻譯 API**: 確認 `/api/translate` 至少回傳 mock 數據
4. **檢查依賴**: console 不應出現「module not found: pinyin-pro」

### 圖片不補貨
1. **檢查圖片 API**: Network 面板是否看到 `/api/gen/image` 請求
   - 若 404，檢查 route 文件名稱與 POST body 格式
2. **檢查狀態更新**: console 中 `imageUrl` 是否填回到狀態
   - skeleton 是否被替換為實際圖片
3. **檢查背景補貨**: 確認 `ensureStock` 是否被調用
   - 建議將 `minCount` 設大一些方便觀察

### UI 預設非英文
1. **檢查中間件**: 確認 `middleware.ts` 和 `layout.tsx` 配置如上
2. **清除快取**: 刪除 `.next` 資料夾後重新執行 `npm run dev`
3. **檢查 hydration**: 控制台若有 hydration 警告，確保 `messages/en.json` key 完整

### 常用調試指令
```bash
# 清除 Next.js 快取並重建
rm -rf .next && npm run build

# 檢查 TypeScript 編譯錯誤
npx tsc --noEmit

# 檢查 Piper TTS 是否安裝
npm run check:piper

# 重新安裝依賴
rm -rf node_modules package-lock.json && npm install
```

### 調試頁面 (`/debug`)
訪問 `/debug` 頁面進行系統檢測：
- **TTS Test**: 測試 Piper TTS 和 WebSpeech 降級
- **Hint Test**: 測試中英翻譯和拼音生成
- **Image Test**: 測試圖片自動生成
- **System Info**: 顯示瀏覽器和環境信息
