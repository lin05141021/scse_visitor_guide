// ============================================================================
// visitorHelpers.js — 民眾導覽純前端小工具（完全免後端！）
// 1. downloadEventIcs(ev)：一鍵產生標準 .ics 行事曆檔，iPhone / Android / Google 日曆皆可匯入並提前 10 分鐘提醒
// 2. getLiveEventTag(ev)：依當下時間標示「🔴 進行中 / 🟡 即將開始 / 📅 預計登場」
// 3. formatVisitSummaryForLine(...)：把待逛／已逛清單與個人筆記整理成好讀的 LINE 訊息文字
// ============================================================================

window.VisitorHelpers = {
  /**
   * 將單場論壇／活動轉為標準 iCalendar (.ics) 檔案並觸發下載，
   * 內建提前 10 分鐘通知鬧鐘（VALARM）。
   */
  downloadEventIcs(ev, lang = "zh") {
    const cleanDate = String(ev.date || "2027-03-23").replace(/-/g, "");
    const cleanStart = String(ev.start_time || "10:00").replace(/:/g, "") + "00";
    const cleanEnd = String(ev.end_time || "11:00").replace(/:/g, "") + "00";
    const title = lang === "en" ? (ev.title_en || ev.title_zh) : ev.title_zh;
    const loc = `南港展覽館二館 ${ev.floor || ""} ${ev.location || ""}`.trim();
    const desc = [
      ev.desc_zh || "",
      ev.register_url ? `報名/活動連結：${ev.register_url}` : "",
    ]
      .filter(Boolean)
      .join("\\n");

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//SCSE 2027//Visitor Guide//ZH",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${ev.id || Date.now()}@scse2027.tw`,
      `DTSTART;TZID=Asia/Taipei:${cleanDate}T${cleanStart}`,
      `DTEND;TZID=Asia/Taipei:${cleanDate}T${cleanEnd}`,
      `SUMMARY:[2027智慧城市展] ${title}`,
      `LOCATION:${loc}`,
      `DESCRIPTION:${desc}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT10M",
      "ACTION:DISPLAY",
      `DESCRIPTION:10 分鐘後開始：${title}（${loc}）`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsLines], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SCSE2027_${ev.id || "event"}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  /**
   * 依手機系統當下時間判斷活動是否正在進行或即將開始。
   */
  getLiveEventBadge(ev, lang = "zh") {
    if (!ev.date || !ev.start_time || !ev.end_time) return null;
    try {
      const now = new Date();
      const start = new Date(`${ev.date}T${ev.start_time}:00`);
      const end = new Date(`${ev.date}T${ev.end_time}:00`);
      if (now >= start && now <= end) {
        return {
          type: "live",
          label: lang === "en" ? "LIVE NOW" : "🔴 進行中",
          cls: "bg-rose-500 text-white animate-pulse",
        };
      }
      const diffMins = (start - now) / 60000;
      if (diffMins > 0 && diffMins <= 45) {
        return {
          type: "soon",
          label: lang === "en" ? `Starts in ${Math.round(diffMins)}m` : `🟡 ${Math.round(diffMins)} 分鐘後開始`,
          cls: "bg-amber-400 text-slate-950",
        };
      }
      if (now > end) {
        return {
          type: "ended",
          label: lang === "en" ? "Ended" : "已結束",
          cls: "bg-slate-800 text-slate-400",
        };
      }
    } catch {}
    return null;
  },

  /**
   * 依目前樓層的攤位動態組成 3 條精選「30 秒主題推薦路線」，
   * 1 月底正式平面圖換上後會自動抓取對應領域前 4 大代表攤位，免手動重寫！
   */
  buildTourRoutes(allBooths) {
    const exhibitors = (allBooths || []).filter((b) => b.item_type === "exhibitor");
    const pickTop = (predicate, maxN = 4) =>
      exhibitors
        .filter(predicate)
        .sort((a, b) => (b.booth_count || 0) - (a.booth_count || 0))
        .slice(0, maxN);

    const routes = [
      {
        id: "route_ai",
        icon: "🤖",
        name_zh: "AI 與智慧應用必看路線",
        name_en: "AI & Innovation Trail",
        desc_zh: "精選指標 AI 應用與系統整合大廠，約 60 分鐘逛完精華",
        desc_en: "Top AI & system integration showcases (~60 mins)",
        stops: pickTop((b) => b.domain === "AI應用" || b.domain === "電子製造/系統整合服務", 4),
      },
      {
        id: "route_netzero",
        icon: "🌿",
        name_zh: "淨零永續與能源轉型路線",
        name_en: "Net Zero & Green Energy Trail",
        desc_zh: "聚焦減碳、儲能、綠能微電網與永續城市解方",
        desc_en: "Decarbonization, green energy & sustainable solutions",
        stops: pickTop((b) => b.domain === "淨零永續" || b.domain === "能源轉型", 4),
      },
      {
        id: "route_gov",
        icon: "🏛️",
        name_zh: "智慧治理與特色主題路線",
        name_en: "Smart Governance & Featured Trail",
        desc_zh: "一次掌握市政數位轉型、智慧交通與特色主題館",
        desc_en: "City governance, smart mobility & themed pavilions",
        stops: pickTop((b) => b.domain === "智慧治理" || b.domain === "特色主題區" || b.domain === "安全城市", 4),
      },
    ];
    return routes.filter((r) => r.stops.length > 0);
  },

  /**
   * 嚴格驗證 URL 傳入之攤位編號（trim + 大寫 + 僅允許英數字與連字號），阻擋 XSS 與任意注入。
   */
  sanitizeBoothParam(raw) {
    const cleaned = String(raw || "").trim().toUpperCase();
    if (!cleaned || cleaned.length > 24) return "";
    return /^[A-Z0-9-]+$/.test(cleaned) ? cleaned : "";
  },

  /**
   * 組合導覽頁 → 外部 AI 商機媒合網頁之安全查詢參數網址（嚴禁帶入任何 Token／Email／個資）。
   * 參數：floor (1F|4F)、booth (選填)、lang (zh|en)、utm_source=visitor_guide、return_url。
   */
  buildExternalMatchUrl({ baseUrl, floor = "1F", boothNo = "", lang = "zh", returnUrl = "" } = {}) {
    const rawBase = String(baseUrl || "").trim();
    if (!rawBase || !/^https?:\/\//i.test(rawBase)) return "";
    try {
      const url = new URL(rawBase);
      const safeFloor = floor === "4F" ? "4F" : "1F";
      const safeLang = lang === "en" ? "en" : "zh";
      const safeBooth = this.sanitizeBoothParam(boothNo);
      const defaultReturn = "https://lin05141021.github.io/scse_visitor_guide/";
      const safeReturn = /^https?:\/\//i.test(String(returnUrl || "").trim())
        ? String(returnUrl).trim().split("?")[0].split("#")[0]
        : defaultReturn;

      url.searchParams.set("floor", safeFloor);
      if (safeBooth) {
        url.searchParams.set("booth", safeBooth);
      } else {
        url.searchParams.delete("booth");
      }
      url.searchParams.set("lang", safeLang);
      url.searchParams.set("utm_source", "visitor_guide");
      url.searchParams.set("return_url", safeReturn);
      return url.toString();
    } catch {
      return "";
    }
  },

  /**
   * 產生可直接貼進 LINE / Email 的「我的 2027 智慧城市展逛展紀錄」（純文字紀錄，不塞原始網址避免 LINE 誤判成連結預覽卡片）。
   */
  formatVisitSummaryForLine(favBooths, visitedIds, notesByBooth, lang = "zh") {
    const isEn = lang === "en";
    const list = favBooths || [];
    if (list.length === 0) return "";
    const visitedSet = new Set(visitedIds || []);
    const doneCnt = list.filter((b) => visitedSet.has(b.id)).length;
    const header = isEn
      ? `🏙️ My 2027 SCSE Visit Notes (${doneCnt}/${list.length} visited)`
      : `🏙️ 2027 智慧城市展｜我的逛展清單與筆記（已逛 ${doneCnt}/${list.length} 家）`;
    const lines = [header, "────────────────────"];
    list.forEach((b, idx) => {
      const done = visitedSet.has(b.id) ? "✅" : "⬜";
      const name = isEn
        ? (b.display_name_en || b.company_en || b.display_name)
        : (b.display_name || b.company_zh);
      const fullName = isEn ? b.company_en : b.company_zh;
      const showFull = fullName && fullName !== name ? `（${fullName}）` : "";
      const note = String((notesByBooth && notesByBooth[b.id]) || "").trim();
      lines.push(`${idx + 1}. ${done} [${b.floor} ${b.booth_no}] ${name}${showFull}`);
      if (note) {
        lines.push(`   📝 ${note}`);
      }
    });
    lines.push("────────────────────");
    lines.push(isEn ? "2027 SCSE Smart Visitor Guide" : "2027 智慧城市展互動觀展導覽紀錄");
    return lines.join("\n");
  },

  /**
   * 產生 LINE 原生分享文字連結（點一下直接開啟 LINE 選擇聊天室並帶入完整紀錄文字，不會變成網頁網址）。
   */
  buildLineShareTextUrl(text) {
    const clean = String(text || "").trim();
    if (!clean) return "";
    return `https://line.me/R/share?text=${encodeURIComponent(clean)}`;
  },

  /**
   * 跨平台可靠複製文字（修正 iOS Safari / LINE 內建瀏覽器 / iframe 因 async 失去點擊授權導致剪貼簿仍停留在舊網址的問題）。
   */
  async copyTextReliably(text) {
    const val = String(text || "");
    if (!val) return false;

    // 1. 先同步嘗試 execCommand（保留點擊事件當下之 user gesture，iOS Safari 與 iframe 都能生效）
    let syncOk = false;
    try {
      const ta = document.createElement("textarea");
      ta.value = val;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, val.length);
      syncOk = Boolean(document.execCommand("copy"));
      ta.remove();
    } catch {
      syncOk = false;
    }
    if (syncOk) return true;

    // 2. 再使用現代 Clipboard API（HTTPS 頂層視窗）
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(val);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  },
};
