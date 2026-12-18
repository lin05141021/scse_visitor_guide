// ============================================================================
// App.jsx — 2027 智慧城市展｜五大模組化動態導覽總控（v2 清爽重構版）
// ============================================================================
// 架構設計：
//   1. activeModule === null  → 顯示專屬封面頁 (LandingCover)
//   2. activeModule 有值時     → 顯示極簡頂部列 (TopNav) ＋ 互動平面圖主軸 (InteractiveMap)
//      ＋ 響應式模組面板：網頁版右側固定側欄 (md:w-[390px])／手機版下方可收合升起抽屜 (Bottom Sheet)
//   3. 五大獨立模組互不干擾：explore(自由探索) / tour(主題導覽) / match(AI媒合) / events(論壇活動) / info(觀展須知)
// ============================================================================

const { useState, useEffect, useMemo } = React;
const FAV_STORAGE_KEY = "scse2027_visitor_favorites_v1";

function parseCsvRows(csvText) {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const parseLine = (line) => {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') { inQuotes = !inQuotes; }
      else if (ch === "," && !inQuotes) { out.push(cur.trim()); cur = ""; }
      else { cur += ch; }
    }
    out.push(cur.trim());
    return out;
  };
  const headers = parseLine(lines[0]);
  return lines.slice(1).map((line) => {
    const vals = parseLine(line);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = vals[idx] || ""; });
    return obj;
  });
}

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // 核心導覽狀態：null 代表封面頁；否則為五大模組之一
  const [activeModule, setActiveModule] = useState(null); // null | "explore" | "tour" | "match" | "events" | "info"
  const [floor, setFloor] = useState("1F");
  const [lang, setLang] = useState("zh");
  const [selectedBooth, setSelectedBooth] = useState(null);

  // 自由探索專屬狀態
  const [activeDomain, setActiveDomain] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // 主題導覽專屬狀態
  const [activeRoute, setActiveRoute] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || "[]"); } catch { return []; }
  });
  const [visitedIds, setVisitedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem("scse2027_visitor_visited_v1") || "[]"); } catch { return []; }
  });
  const [notesByBooth, setNotesByBooth] = useState(() => {
    try { return JSON.parse(localStorage.getItem("scse2027_visitor_notes_v1") || "{}"); } catch { return {}; }
  });

  // 手機版下方升起抽屜展開／收合狀態（自由探索預設收合，先看完整地圖）
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  useEffect(() => { try { localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favorites)); } catch { } }, [favorites]);
  useEffect(() => { try { localStorage.setItem("scse2027_visitor_visited_v1", JSON.stringify(visitedIds)); } catch { } }, [visitedIds]);
  useEffect(() => { try { localStorage.setItem("scse2027_visitor_notes_v1", JSON.stringify(notesByBooth)); } catch { } }, [notesByBooth]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? "" : cur)), 2500);
  };

  // 載入公開資料並處理 QR Code 網址參數直達
  useEffect(() => {
    let cancelled = false;
    async function loadAllData() {
      try {
        const resp = await fetch("./data/visitor_data.json?_=" + Date.now());
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const json = await resp.json();

        const csvUrl = (json?.meta?.events_sheet_csv_url || "").trim();
        if (csvUrl) {
          try {
            const csvResp = await fetch(csvUrl);
            if (csvResp.ok) {
              const rows = parseCsvRows(await csvResp.text());
              if (rows.length > 0) {
                json.events = rows.map((r, idx) => ({
                  id: r["活動ID"] || `EVT-${idx + 1}`,
                  date: r["日期"] || "",
                  start_time: r["開始時間"] || "",
                  end_time: r["結束時間"] || "",
                  floor: r["樓層"] || "1F",
                  location: r["場地或攤位號"] || "",
                  title_zh: r["活動名稱(中)"] || "",
                  title_en: r["活動名稱(英)"] || "",
                  domain: r["主題領域"] || "大會主活動",
                  status: r["報名狀態"] || "開放報名",
                  register_url: r["報名連結"] || "",
                  desc_zh: r["活動簡介"] || "",
                }));
              }
            }
          } catch { }
        }

        if (!cancelled) {
          setData(json);
          setLoading(false);

          const params = new URLSearchParams(window.location.search);
          const pLang = params.get("lang");
          const pFloor = params.get("floor");
          const pModule = params.get("module") || params.get("tab");
          const pBooth = params.get("booth");
          const pZone = params.get("zone");

          if (pLang === "en") setLang("en");
          if (pFloor === "1F" || pFloor === "4F") setFloor(pFloor);
          if (pZone) setActiveDomain(pZone);

          if (pModule && ["explore", "tour", "match", "events", "info"].includes(pModule)) {
            setActiveModule(pModule);
            setMobileSheetExpanded(pModule !== "explore");
          }

          if (pBooth) {
            const all = [...(json.booths["1F"] || []), ...(json.booths["4F"] || [])];
            const found = all.find(
              (b) => b.booth_no === pBooth || b.display_name === pBooth || b.id === pBooth
            );
            if (found) {
              setFloor(found.floor);
              setSelectedBooth(found);
              setActiveModule(pModule && ["explore", "tour", "match", "events", "info"].includes(pModule) ? pModule : "explore");
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(String(err));
          setLoading(false);
        }
      }
    }
    loadAllData();
    return () => { cancelled = true; };
  }, []);

  const allBooths = useMemo(() => {
    if (!data?.booths) return [];
    return [...(data.booths["1F"] || []), ...(data.booths["4F"] || [])];
  }, [data]);

  const currentFloorBooths = useMemo(() => {
    if (!data?.booths) return [];
    return data.booths[floor] || [];
  }, [data, floor]);

  const tourRoutes = useMemo(() => {
    return window.VisitorHelpers ? window.VisitorHelpers.buildTourRoutes(allBooths) : [];
  }, [allBooths]);

  const toggleFavorite = (boothId) => {
    const adding = !favorites.includes(boothId);
    setFavorites((prev) =>
      prev.includes(boothId) ? prev.filter((id) => id !== boothId) : [...prev, boothId]
    );
    const b = allBooths.find((x) => x.id === boothId);
    window.VisitorTracker?.track(adding ? "booth_favorite" : "booth_unfavorite", {
      module: activeModule || "tour",
      floor: b?.floor || floor,
      lang,
      target_id: b?.booth_no || boothId,
      target_name: b?.display_name || b?.company_zh || boothId,
      domain: b?.domain || "",
    });
  };

  const toggleVisited = (boothId) => {
    const marking = !visitedIds.includes(boothId);
    setVisitedIds((prev) =>
      prev.includes(boothId) ? prev.filter((id) => id !== boothId) : [...prev, boothId]
    );
    if (marking) {
      const b = allBooths.find((x) => x.id === boothId);
      window.VisitorTracker?.track("booth_visited", {
        module: activeModule || "tour",
        floor: b?.floor || floor,
        lang,
        target_id: b?.booth_no || boothId,
        target_name: b?.display_name || b?.company_zh || boothId,
        domain: b?.domain || "",
      });
    }
  };

  const updateBoothNote = (boothId, text) => {
    setNotesByBooth((prev) => ({ ...prev, [boothId]: text }));
  };

  // 監聽瀏覽器「上一頁／下一頁」，確保返回封面時正常闔上書本
  useEffect(() => {
    const onPopState = (ev) => {
      const stateMod = ev?.state?.module;
      const params = new URLSearchParams(window.location.search);
      const pMod = stateMod !== undefined ? stateMod : (params.get("module") || params.get("tab"));
      if (pMod && ["explore", "tour", "match", "events", "info"].includes(pMod)) {
        setActiveModule(pMod);
        setMobileSheetExpanded(pMod !== "explore");
      } else {
        setActiveModule(null);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleEnterModule = (modId) => {
    setActiveModule(modId);
    // 自由探索下方功能列預設收合，讓民眾一進入直接看到完整平面圖；其餘模組展開對應面板
    setMobileSheetExpanded(modId ? modId !== "explore" : false);
    window.VisitorTracker?.track(modId ? "module_enter" : "cover_return", {
      module: modId || "cover",
      floor,
      lang,
      target_id: modId || "cover",
      target_name: modId || "cover",
    });
    try {
      // 保留瀏覽器上一頁返回封面能力，同時維持乾淨網址（避免按 F5 重新整理時卡在內頁看不到封面）
      window.history.pushState({ module: modId || null }, "", window.location.pathname);
    } catch { }
  };

  const handleSelectBoothOnMap = (booth) => {
    if (booth && booth.floor && booth.floor !== floor) {
      setFloor(booth.floor);
    }
    setSelectedBooth(booth);
    if (booth) {
      setMobileSheetExpanded(true);
      window.VisitorTracker?.track(
        booth.item_type === "facility" ? "facility_locate" : "booth_view",
        {
          module: activeModule || "explore",
          floor: booth.floor || floor,
          lang,
          target_id: booth.booth_no || booth.id,
          target_name: booth.display_name || booth.company_zh || "",
          domain: booth.domain || "",
        }
      );
    }
  };

  const handleLocateEventOnMap = (targetFloor, targetLocation) => {
    const fl = targetFloor === "4F" ? "4F" : "1F";
    setFloor(fl);
    const floorList = data?.booths?.[fl] || [];
    const match = floorList.find(
      (b) => b.booth_no === targetLocation || b.display_name === targetLocation
    );
    window.VisitorTracker?.track("event_locate", {
      module: activeModule || "events",
      floor: fl,
      lang,
      target_id: targetLocation,
      target_name: match?.display_name || targetLocation,
      domain: match?.domain || "",
    });
    if (match) {
      setSelectedBooth(match);
      // 手機版定位場地時順手收合抽屜，讓民眾立刻看到上方發光的舞台位置！
      if (window.innerWidth < 768) setMobileSheetExpanded(false);
      showToast(lang === "en" ? `Located: ${fl} ${targetLocation}` : `📍 已於地圖標示：${fl} ${targetLocation}`);
    }
  };

  const handleSelectRoute = (routeObj) => {
    setActiveRoute(routeObj);
    if (routeObj && routeObj.stops && routeObj.stops.length > 0) {
      setFloor(routeObj.stops[0].floor);
      window.VisitorTracker?.track("route_select", {
        module: "tour",
        floor: routeObj.stops[0].floor,
        lang,
        target_id: routeObj.id,
        target_name: routeObj.name_zh || routeObj.name_en,
      });
      showToast(
        lang === "en"
          ? `Route active: ${routeObj.name_en}`
          : `🎯 已套用「${routeObj.name_zh}」（地圖已標出站點編號）`
      );
    }
  };

  const handleSaveRouteToFavorites = (stops) => {
    const ids = (stops || []).map((s) => s.id);
    setFavorites((prev) => Array.from(new Set([...prev, ...ids])));
    (stops || []).forEach((s) => {
      window.VisitorTracker?.track("booth_favorite", {
        module: "tour",
        floor: s.floor || floor,
        lang,
        target_id: s.booth_no || s.id,
        target_name: s.display_name || s.company_zh || "",
        domain: s.domain || "",
        extra: "via_route_batch",
      });
    });
    showToast(
      lang === "en"
        ? `Added ${ids.length} stops to My Plan!`
        : `⭐ 已將整條路線共 ${ids.length} 站加入待逛清單！`
    );
  };

  if (loading) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F1F5FA] text-slate-600 gap-3">
        <div className="w-9 h-9 rounded-full border-4 border-[#46237F] border-t-transparent animate-spin"></div>
        <div className="text-sm font-bold text-slate-700">載入 2027 智慧城市展導覽資料中...</div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F1F5FA] p-6">
        <div className="max-w-md bg-white border border-rose-200 rounded-2xl p-6 text-center space-y-2 shadow-sm">
          <div className="text-rose-600 font-extrabold text-base">無法載入導覽資料</div>
          <p className="text-xs text-slate-600">{errorMsg}</p>
        </div>
      </div>
    );
  }

  // ── 畫面 1：專屬封面頁（一打開先看到封面與五大功能模組入口） ────────────────
  if (!activeModule) {
    return (
      <window.LandingCover
        meta={data.meta}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === "zh" ? "en" : "zh"))}
        onEnterModule={handleEnterModule}
      />
    );
  }

  const isEn = lang === "en";
  const moduleTitles = {
    explore: isEn ? "🗺️ Free Explore" : "🗺️ 自由探索",
    tour: isEn ? "🎯 Themed Tour & My Plan" : "🎯 主題導覽與待逛清單",
    match: isEn ? "🤝 AI Matchmaking" : "🤝 AI 商機媒合",
    events: isEn ? "📅 Forums & Events" : "📅 論壇活動時間表",
    info: isEn ? "ℹ️ Visitor Info" : "ℹ️ 觀展須知",
  };

  const renderActivePanel = () => {
    if (activeModule === "explore") {
      return (
        <window.ExplorePanel
          lang={lang}
          floor={floor}
          booths={currentFloorBooths}
          domains={data.domains}
          events={data.events}
          selectedBooth={selectedBooth}
          activeDomain={activeDomain}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectDomain={setActiveDomain}
          onSelectBooth={handleSelectBoothOnMap}
          onJumpToEventsModule={() => handleEnterModule("events")}
          onLocateEvent={handleLocateEventOnMap}
        />
      );
    }
    if (activeModule === "tour") {
      return (
        <window.TourPanel
          lang={lang}
          allBooths={allBooths}
          tourRoutes={tourRoutes}
          activeRoute={activeRoute}
          selectedBooth={selectedBooth}
          favorites={favorites}
          visitedIds={visitedIds}
          notesByBooth={notesByBooth}
          onSelectRoute={handleSelectRoute}
          onSaveRouteToFavorites={handleSaveRouteToFavorites}
          onSelectBooth={handleSelectBoothOnMap}
          onToggleFavorite={toggleFavorite}
          onToggleVisited={toggleVisited}
          onChangeNote={updateBoothNote}
        />
      );
    }
    if (activeModule === "match") {
      return (
        <window.MatchmakingPanel
          lang={lang}
          selectedBooth={selectedBooth}
          booths={currentFloorBooths}
          onSelectBooth={handleSelectBoothOnMap}
        />
      );
    }
    if (activeModule === "events") {
      return (
        <window.EventsPanel
          events={data.events}
          lang={lang}
          onLocateOnMap={handleLocateEventOnMap}
        />
      );
    }
    return (
      <window.InfoPanel
        lang={lang}
        floor={floor}
        booths={currentFloorBooths}
        onLocateFacility={(fac) => {
          setSelectedBooth(fac);
          if (window.innerWidth < 768) setMobileSheetExpanded(false);
          showToast(`📍 ${fac.floor} ${isEn ? fac.display_name_en : fac.display_name}`);
        }}
      />
    );
  };

  // ── 畫面 2：以互動平面圖為主軸 ＋ 電腦版加寬右側欄 / 手機版下方升起抽屜（淺色專業版） ──
  return (
    <div className="h-screen flex flex-col bg-[#F1F5FA] text-slate-900 overflow-hidden relative app-workspace-enter">
      <window.TopNav
        lang={lang}
        floor={floor}
        activeModule={activeModule}
        onBackToCover={() => handleEnterModule(null)}
        onSelectModule={handleEnterModule}
        onFloorChange={(fl) => {
          setFloor(fl);
          setSelectedBooth(null);
          window.VisitorTracker?.track("floor_switch", {
            module: activeModule || "explore",
            floor: fl,
            lang,
            target_id: fl,
            target_name: fl,
          });
        }}
        onToggleLang={() => {
          const nextL = lang === "zh" ? "en" : "zh";
          setLang(nextL);
          window.VisitorTracker?.track("lang_switch", {
            module: activeModule || "explore",
            floor,
            lang: nextL,
            target_id: nextL,
            target_name: nextL === "en" ? "English" : "繁體中文",
          });
        }}
      />

      {/* 主工作區：電腦版左右並排（左圖右寬欄）、手機版全幅地圖＋底部升起抽屜 */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* 左側／背景主軸：乾淨的互動平面圖 */}
        <window.InteractiveMap
          floor={floor}
          lang={lang}
          activeModule={activeModule}
          booths={currentFloorBooths}
          events={data.events}
          activeDomain={activeDomain}
          activeRoute={activeRoute}
          selectedBoothId={selectedBooth?.id || null}
          mobileSheetExpanded={mobileSheetExpanded}
          searchQuery={searchQuery}
          favorites={favorites}
          visitedIds={visitedIds}
          onSelectBooth={handleSelectBoothOnMap}
        />

        {/* 網頁版：右側加寬白底側欄 (md: 440px / lg: 490px / xl: 530px) */}
        <aside className="hidden md:flex md:flex-col w-[440px] lg:w-[490px] xl:w-[530px] shrink-0 bg-white border-l border-slate-200 overflow-hidden z-20 shadow-[-4px_0_20px_rgba(15,23,42,0.06)]">
          <div className="flex-1 overflow-y-auto p-5">{renderActivePanel()}</div>
        </aside>

        {/* 手機版：下方升起淺色抽屜 Bottom Sheet */}
        <section
          className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t-2 border-[#46237F]/70 rounded-t-2xl shadow-[0_-10px_30px_rgba(15,23,42,0.16)] flex flex-col transition-all duration-200 ${mobileSheetExpanded ? "h-[60vh]" : "h-[54px]"
            }`}
        >
          {/* 抽屜把手列 */}
          <button
            onClick={() => setMobileSheetExpanded((v) => !v)}
            className="w-full px-4 py-3 flex items-center justify-between bg-[#F8FAFC] border-b border-slate-200 rounded-t-2xl shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-1 rounded-full bg-[#46237F]/50 inline-block shrink-0"></span>
              <span className="text-xs font-extrabold text-slate-900 truncate">
                {moduleTitles[activeModule]}
                {selectedBooth && activeModule === "explore"
                  ? ` • ${isEn ? selectedBooth.display_name_en : selectedBooth.display_name}`
                  : ""}
              </span>
            </div>
            <span className="text-[11px] font-bold text-[#46237F] shrink-0">
              {mobileSheetExpanded ? (isEn ? "Collapse ▼" : "收合看地圖 ▼") : (isEn ? "Expand ▲" : "展開內容 ▲")}
            </span>
          </button>

          {/* 抽屜主內容區 */}
          {mobileSheetExpanded && (
            <div className="flex-1 overflow-y-auto p-4 bg-white">{renderActivePanel()}</div>
          )}
        </section>
      </div>

      {/* 輕量浮動提示條 */}
      {toastMsg && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-[#2A1B4D] text-white text-xs font-bold shadow-lg border border-purple-300/40">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
