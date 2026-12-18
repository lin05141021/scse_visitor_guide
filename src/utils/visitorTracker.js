// ============================================================================
// visitorTracker.js — 2027 SCSE 參觀者手冊「零個資批次熱點追蹤器」 (v1.0)
// ============================================================================
// 設計重點：
//   1. 完全零個資：不紀錄姓名、手機、Email 或 IP，僅於 sessionStorage 產生匿名 session_id。
//   2. 與平面圖解耦：全部綁定 booth_no / company_name / domain / module / event_id，
//      未來更換 2027 正式 PDF 平面圖時埋點程式碼 0 改動，熱力圖自動對齊新座標。
//   3. 批次減壓傳輸：每 15 秒或累積 12 筆才打包送出 1 次請求；離頁／切換分頁時以
//      navigator.sendBeacon() 補送，輕鬆撐住展期尖峰人潮。
//   4. 測試／正式自動隔離：本機 localhost 自動標記 env="test"、正式網址自動標記 env="prod"
//      （亦可透過網址 ?env=test 或 ?env=prod 覆寫），開展數據絕不被測試點擊污染。
//   5. 選配 GA4 雙軌轉送：填入 GA4_MEASUREMENT_ID 即自動同步上報至 Google Analytics 4。
// ============================================================================

(function () {
  "use strict";

  // ★ 部署設定：
  //   1. 部署 visitor_guide/gas/AnalyticsCode.gs 後，將 /exec 網址貼至此處（留空時僅存於本機紀錄方便檢驗）
  //   2. 若需同步掛載 GA4（看海外買主國籍與總不重複人數），填入 "G-XXXXXXXXXX" 即可
  const ANALYTICS_GAS_URL = "";
  const GA4_MEASUREMENT_ID = "";

  const FLUSH_INTERVAL_MS = 15000;
  const MAX_BATCH_SIZE = 12;
  const LOCAL_LOG_KEY = "scse2027_analytics_local_log_v1";
  const LOCAL_LOG_MAX = 300;
  const SESSION_KEY = "scse2027_anon_sid_v1";

  let queue = [];
  let searchTimer = null;
  let lastClickKey = "";
  let lastClickTs = 0;

  function detectEnv() {
    try {
      const p = new URLSearchParams(window.location.search).get("env");
      if (p === "test" || p === "prod") return p;
    } catch (_e) {}
    const host = (window.location.hostname || "").toLowerCase();
    if (!host || host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return "test";
    }
    return "prod";
  }

  function detectDevice() {
    return window.innerWidth < 768 ? "mobile" : "desktop";
  }

  function getAnonSessionId() {
    try {
      let sid = sessionStorage.getItem(SESSION_KEY);
      if (!sid) {
        sid = "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem(SESSION_KEY, sid);
      }
      return sid;
    } catch (_e) {
      return "s_" + Math.random().toString(36).slice(2, 10);
    }
  }

  function nowTaipeiIso() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes()) +
      ":" +
      pad(d.getSeconds())
    );
  }

  // 選配自動載入 GA4
  function initGa4IfConfigured() {
    if (!GA4_MEASUREMENT_ID) return;
    if (document.getElementById("scse-ga4-script")) return;
    const s = document.createElement("script");
    s.id = "scse-ga4-script";
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_MEASUREMENT_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", GA4_MEASUREMENT_ID, { anonymize_ip: true });
  }

  function appendToLocalLog(evObj) {
    try {
      const cur = JSON.parse(localStorage.getItem(LOCAL_LOG_KEY) || "[]");
      cur.push(evObj);
      if (cur.length > LOCAL_LOG_MAX) {
        cur.splice(0, cur.length - LOCAL_LOG_MAX);
      }
      localStorage.setItem(LOCAL_LOG_KEY, JSON.stringify(cur));
    } catch (_e) {}
  }

  function flush(useBeacon) {
    if (!queue.length) return;
    const batch = queue.splice(0, queue.length);
    if (!ANALYTICS_GAS_URL) return;

    const bodyStr = JSON.stringify({ events: batch });
    if (useBeacon && navigator.sendBeacon) {
      try {
        const blob = new Blob([bodyStr], { type: "text/plain;charset=utf-8" });
        navigator.sendBeacon(ANALYTICS_GAS_URL, blob);
        return;
      } catch (_e) {}
    }

    try {
      fetch(ANALYTICS_GAS_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: bodyStr,
        keepalive: true,
      }).catch(function () {});
    } catch (_e) {}
  }

  function track(eventType, payload) {
    const p = payload || {};
    const dedupKey = eventType + "|" + (p.module || "") + "|" + (p.target_id || "") + "|" + (p.extra || "");
    const nowMs = Date.now();
    // 防止同事件 600ms 內雙擊灌水
    if (dedupKey === lastClickKey && nowMs - lastClickTs < 600) {
      return;
    }
    lastClickKey = dedupKey;
    lastClickTs = nowMs;

    const record = {
      timestamp: nowTaipeiIso(),
      env: detectEnv(),
      session_id: getAnonSessionId(),
      device: detectDevice(),
      lang: String(p.lang || "zh"),
      event_type: String(eventType || "unknown"),
      module: String(p.module || ""),
      floor: String(p.floor || ""),
      target_id: String(p.target_id || ""),
      target_name: String(p.target_name || ""),
      domain: String(p.domain || ""),
      extra: String(p.extra || "").slice(0, 120),
    };

    appendToLocalLog(record);
    queue.push(record);

    // 同步轉送 GA4（若有啟用）
    if (typeof window.gtag === "function" && GA4_MEASUREMENT_ID) {
      try {
        window.gtag("event", record.event_type, {
          module_name: record.module,
          floor_name: record.floor,
          target_id: record.target_id,
          target_name: record.target_name,
          domain_name: record.domain,
          env_mode: record.env,
        });
      } catch (_e) {}
    }

    if (queue.length >= MAX_BATCH_SIZE) {
      flush(false);
    }
  }

  // 搜尋關鍵字防抖（使用者停打 800ms 且長度 >= 2 才記錄 1 筆完整詞彙）
  function trackSearch(rawQuery, meta) {
    if (searchTimer) clearTimeout(searchTimer);
    const cleaned = String(rawQuery || "").trim();
    if (cleaned.length < 2) return;
    searchTimer = setTimeout(function () {
      track("search_query", {
        module: (meta && meta.module) || "explore",
        floor: (meta && meta.floor) || "",
        lang: (meta && meta.lang) || "zh",
        target_id: cleaned.toLowerCase(),
        target_name: cleaned,
        extra: "len=" + cleaned.length,
      });
    }, 800);
  }

  function getLocalLog() {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_LOG_KEY) || "[]");
    } catch (_e) {
      return [];
    }
  }

  function clearLocalLog() {
    try {
      localStorage.removeItem(LOCAL_LOG_KEY);
    } catch (_e) {}
  }

  // 定期批次送出 ＋ 離頁 / 切背景時以 sendBeacon 保底送出
  setInterval(function () {
    flush(false);
  }, FLUSH_INTERVAL_MS);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flush(true);
  });
  window.addEventListener("pagehide", function () {
    flush(true);
  });

  initGa4IfConfigured();

  window.VisitorTracker = {
    track: track,
    trackSearch: trackSearch,
    flush: flush,
    getLocalLog: getLocalLog,
    clearLocalLog: clearLocalLog,
    getEnv: detectEnv,
    hasCloudEndpoint: Boolean(ANALYTICS_GAS_URL),
  };
})();
