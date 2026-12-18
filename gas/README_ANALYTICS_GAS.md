# 2027 SCSE 參觀者手冊熱點追蹤 — Google Apps Script 收點部署指南

## 部署步驟（3 分鐘完成）
1. 在受限制的雲端資料夾建立一張新的 Google 試算表，命名為《2027智慧城市展_觀展熱點追蹤紀錄》（權限維持 **受限制**，與展務專屬機器人共用即可）。
2. 點試算表上方 **「擴充功能 ＞ Apps Script」**，清空程式碼並貼上本資料夾的 `AnalyticsCode.gs`。
3. 左側 **「專案設定 ＞ 指令碼屬性」** 新增：
   - `ANALYTICS_SHEET_ID`：該試算表網址 `/d/.../` 中間的 ID
   - `ANALYTICS_SHEET_NAME`：`visitor_analytics_events`（預設）
4. 右上角 **「部署 ＞ 新增部署作業」** → 類型選「網頁應用程式」→ 執行身分「我」→ 誰可以存取「所有人」→ 複製 `/exec` 網址。
5. 將 `/exec` 網址貼進 `visitor_guide/src/utils/visitorTracker.js` 頂部的 `ANALYTICS_GAS_URL`（若也要掛免費 GA4，順便把 `GA4_MEASUREMENT_ID` 填入即可）。
6. 將同一個試算表 ID 填入展務後台 Streamlit Secrets 的 `[sheets].visitor_analytics_sheet_id`，進入後台 **「觀展熱點」** 即可即時同步檢視排行榜、熱詞與平面圖熱力圖！
