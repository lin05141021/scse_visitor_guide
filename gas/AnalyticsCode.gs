/**
 * AnalyticsCode.gs — 2027 SCSE 參觀者手冊「批次熱點追蹤」Google Apps Script 收點端點
 * ====================================================================================
 * 特色：
 *   1. 單次 doPost 接收前端批次打包之多筆事件（events[]），一次 setValues 寫入受限制 Google Sheet，
 *      大幅降低請求次數與鎖定時間，穩定支撐展期現場人潮。
 *   2. 完全零個資：只存匿名 session_id、裝置類型、語系、事件類型、模組、樓層、攤位號／廠商名／領域。
 *   3. 內建 env（prod / test）欄位，展務後台儀表板可一鍵只看正式展期數據或測試數據。
 *
 * Script Properties 設定（Apps Script → 專案設定 → 指令碼屬性）：
 *   • ANALYTICS_SHEET_ID   : 受限制之《2027智慧城市展_觀展熱點追蹤紀錄》Google Sheet ID
 *   • ANALYTICS_SHEET_NAME : 工作表分頁名稱（預設：visitor_analytics_events）
 */

const ANALYTICS_HEADERS = [
  'timestamp',
  'env',
  'session_id',
  'device',
  'lang',
  'event_type',
  'module',
  'floor',
  'target_id',
  'target_name',
  'domain',
  'extra',
];

function _getAnalyticsSheet() {
  const props = PropertiesService.getScriptProperties();
  const sheetId = props.getProperty('ANALYTICS_SHEET_ID');
  const sheetName = props.getProperty('ANALYTICS_SHEET_NAME') || 'visitor_analytics_events';
  const ss = sheetId ? SpreadsheetApp.openById(sheetId) : SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('找不到目標試算表，請確認腳本已綁定試算表或已設定 ANALYTICS_SHEET_ID');
  }
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    const first = ss.getSheets()[0];
    if (first && first.getLastRow() === 0) {
      first.setName(sheetName);
      sheet = first;
    } else {
      sheet = ss.insertSheet(sheetName);
    }
    sheet.appendRow(ANALYTICS_HEADERS);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(ANALYTICS_HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, service: 'SCSE2027_Visitor_Analytics_Collector' })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'busy' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const payload = JSON.parse(raw);
    const events = Array.isArray(payload.events) ? payload.events : [];
    if (!events.length) {
      return ContentService.createTextOutput(JSON.stringify({ ok: true, written: 0 }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // 單次最多寫入 50 筆（防異常灌水）
    const safeEvents = events.slice(0, 50);
    const rows = safeEvents.map(function (ev) {
      return [
        String(ev.timestamp || ''),
        String(ev.env || 'prod').slice(0, 16),
        String(ev.session_id || '').slice(0, 48),
        String(ev.device || '').slice(0, 16),
        String(ev.lang || 'zh').slice(0, 8),
        String(ev.event_type || '').slice(0, 40),
        String(ev.module || '').slice(0, 32),
        String(ev.floor || '').slice(0, 12),
        String(ev.target_id || '').slice(0, 80),
        String(ev.target_name || '').slice(0, 120),
        String(ev.domain || '').slice(0, 60),
        String(ev.extra || '').slice(0, 120),
      ];
    });

    const sheet = _getAnalyticsSheet();
    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rows.length, ANALYTICS_HEADERS.length).setValues(rows);

    return ContentService.createTextOutput(JSON.stringify({ ok: true, written: rows.length }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
