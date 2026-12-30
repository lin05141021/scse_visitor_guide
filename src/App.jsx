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
  // AI 媒合專屬狀態：預設平面圖收合、側邊欄位放大為雙欄對話示意介面，點擊推薦廠商後才打開平面圖指引
  const [matchMapOpen, setMatchMapOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState("");
  const [fromSource, setFromSource] = useState(""); // e.g. "ai_match"
  const [showFromBanner, setShowFromBanner] = useState(false);

  useEffect(() => { try { localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favorites)); } catch { } }, [favorites]);
  useEffect(() => { try { localStorage.setItem("scse2027_visitor_visited_v1", JSON.stringify(visitedIds)); } catch { } }, [visitedIds]);
  useEffect(() => { try { localStorage.setItem("scse2027_visitor_notes_v1", JSON.stringify(notesByBooth)); } catch { } }, [notesByBooth]);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? "" : cur)), 3200);
  };

  // 統一解析 URL 查詢參數（初始化與網址變更共用，嚴格白名單防 XSS／任意跳轉）
  const applyInboundUrlParams = (jsonData, searchStr = window.location.search) => {
    if (!jsonData?.booths) return;
    const params = new URLSearchParams(searchStr);
    const pLang = String(params.get("lang") || "").trim().toLowerCase();
    const pFloor = String(params.get("floor") || "").trim().toUpperCase();
    const pModule = String(params.get("tab") || params.get("module") || "").trim().toLowerCase();
    const rawBooth = params.get("booth");
    const safeBooth = window.VisitorHelpers?.sanitizeBoothParam
      ? window.VisitorHelpers.sanitizeBoothParam(rawBooth)
      : String(rawBooth || "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
    const pZone = String(params.get("zone") || "").trim();
    const pFrom = String(params.get("from") || "").trim().toLowerCase();

    const validModules = ["explore", "tour", "match", "events", "info"];
    const targetMod = validModules.includes(pModule) ? pModule : "";

    if (pLang === "en" || pLang === "zh") setLang(pLang);
    if (pFloor === "1F" || pFloor === "4F") setFloor(pFloor);
    if (pZone) setActiveDomain(pZone);

    if (pFrom === "ai_match") {
      setFromSource("ai_match");
      setShowFromBanner(true);
    }

    if (targetMod) {
      setActiveModule(targetMod);
      setMobileSheetExpanded(targetMod !== "explore");
    }

    if (rawBooth && String(rawBooth).trim()) {
      const all = [...(jsonData.booths["1F"] || []), ...(jsonData.booths["4F"] || [])];
      let found = null;
      if (safeBooth) {
        if (pFloor === "1F" || pFloor === "4F") {
          found = (jsonData.booths[pFloor] || []).find(
            (b) => String(b.booth_no || "").trim().toUpperCase() === safeBooth
          );
        }
        if (!found) {
          found = all.find(
            (b) => String(b.booth_no || "").trim().toUpperCase() === safeBooth
          );
        }
      }
      const nextMod = targetMod || "explore";
      setActiveModule(nextMod);
      if (found) {
        setFloor(found.floor === "4F" ? "4F" : "1F");
        setSelectedBooth(found);
        setMobileSheetExpanded(true);
      } else {
        setSelectedBooth(null);
        setMobileSheetExpanded(false);
        showToast(
          pLang === "en"
            ? "Booth not found; switched to the interactive floorplan."
            : "查無此攤位，已為您切換至平面圖"
        );
      }
    }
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
          applyInboundUrlParams(json, window.location.search);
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

  // 監聽瀏覽器「上一頁／下一頁」與網址參數變更，支援回跳定位與返回封面
  useEffect(() => {
    const onUrlChange = (ev) => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("booth") || params.get("from") || params.get("tab") || params.get("module")) {
        if (data) applyInboundUrlParams(data, window.location.search);
        return;
      }
      const stateMod = ev?.state?.module;
      if (stateMod && ["explore", "tour", "match", "events", "info"].includes(stateMod)) {
        setActiveModule(stateMod);
        setMobileSheetExpanded(stateMod !== "explore");
      } else {
        setActiveModule(null);
      }
    };
    window.addEventListener("popstate", onUrlChange);
    window.addEventListener("hashchange", onUrlChange);
    return () => {
      window.removeEventListener("popstate", onUrlChange);
      window.removeEventListener("hashchange", onUrlChange);
    };
  }, [data]);

  const handleEnterModule = (modId) => {
    setActiveModule(modId);
    // 進入 AI 媒合時預設收合平面圖、放大雙欄對話視窗；點推薦廠商才展開平面圖指引
    if (modId === "match") {
      setMatchMapOpen(false);
    }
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

  const handleOpenBoothFromMatch = (booth) => {
    if (!booth) return;
    setMatchMapOpen(true);
    if (booth.floor && booth.floor !== floor) {
      setFloor(booth.floor);
    }
    setSelectedBooth(booth);
    // 手機版點擊推薦廠商後自動收合底部抽屜，讓使用者立刻看到高亮的平面圖攤位位置
    if (window.innerWidth < 768) {
      setMobileSheetExpanded(false);
    }
    showToast(
      lang === "en"
        ? `📍 Floorplan guide opened: ${booth.floor} ${booth.booth_no}`
        : `📍 已開啟平面圖指引：${booth.floor} ${booth.booth_no} ${booth.display_name || ""}`
    );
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
          floor={floor}
          selectedBooth={selectedBooth}
          allBooths={allBooths}
          booths={currentFloorBooths}
          mapOpen={matchMapOpen}
          onToggleMapOpen={(open) => {
            setMatchMapOpen(open);
            if (window.innerWidth < 768) {
              setMobileSheetExpanded(!open);
            }
          }}
          onOpenBoothOnMap={handleOpenBoothFromMatch}
          externalMatchBaseUrl={data?.meta?.external_ai_match_url || ""}
          guideBaseUrl={data?.meta?.guide_base_url || "https://lin05141021.github.io/scse_visitor_guide/"}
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

      {/* 來自外部 AI 媒合頁（from=ai_match）時的輕量返回提示列 */}
      {fromSource === "ai_match" && showFromBanner && (() => {
        const backMatchHref = window.VisitorHelpers?.buildExternalMatchUrl({
          baseUrl: data?.meta?.external_ai_match_url || "",
          floor: selectedBooth?.floor || floor,
          boothNo: selectedBooth?.item_type === "exhibitor" ? (selectedBooth.booth_no || "") : "",
          lang,
          returnUrl: data?.meta?.guide_base_url || "https://lin05141021.github.io/scse_visitor_guide/",
        });
        return (
          <div className="px-4 py-1.5 bg-[#E6F7F3] border-b border-[#00B08B]/25 text-[#065F46] text-xs flex items-center justify-between gap-2 shrink-0">
            <span className="font-semibold truncate">
              {isEn
                ? "Viewing floorplan location from External AI Matchmaking"
                : "您正從外部「AI 商機媒合」查看平面圖攤位定位"}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              {backMatchHref && (
                <a
                  href={backMatchHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-0.5 rounded-full bg-[#00B08B] hover:bg-[#008F71] text-white font-bold text-[11px] transition"
                >
                  {isEn ? "Back to AI Match ↗" : "返回 AI 商機媒合 ↗"}
                </a>
              )}
              <button
                type="button"
                onClick={() => setShowFromBanner(false)}
                className="text-emerald-800/70 hover:text-emerald-950 font-bold px-1"
                aria-label="關閉提示"
              >
                ✕
              </button>
            </div>
          </div>
        );
      })()}

      {/* 主工作區：AI 媒合預設收合平面圖、展開全幅雙欄對話；點擊推薦廠商後展開平面圖指引 */}
      {(() => {
        const isMatchFullPane = activeModule === "match" && !matchMapOpen;
        return (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
            {/* 左側／背景主軸：互動平面圖（AI 媒合未點廠商前於桌機版收合） */}
            {!isMatchFullPane && (
              <window.InteractiveMap
                floor={floor}
                lang={lang}
                activeModule={activeModule}
                booths={currentFloorBooths}
                pillars={data?.pillars?.[floor] || []}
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
            )}

            {/* 網頁版：一般模組為加寬右側欄；AI 媒合收合地圖時放大為全幅雙欄工作區 */}
            <aside
              className={
                isMatchFullPane
                  ? "hidden md:flex md:flex-col flex-1 w-full bg-[#F5F7FA] overflow-hidden z-20"
                  : "hidden md:flex md:flex-col w-[440px] lg:w-[490px] xl:w-[530px] shrink-0 bg-white border-l border-slate-200 overflow-hidden z-20 shadow-[-4px_0_20px_rgba(15,23,42,0.06)]"
              }
            >
              <div className={`flex-1 overflow-y-auto ${isMatchFullPane ? "p-5 lg:p-6" : "p-5"}`}>
                {renderActivePanel()}
              </div>
            </aside>

            {/* 手機版：下方升起抽屜（AI 媒合預設幾乎滿版，點擊推薦廠商後自動收合顯示平面圖） */}
            <section
              className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t-2 border-[#46237F]/70 rounded-t-2xl shadow-[0_-10px_30px_rgba(15,23,42,0.16)] flex flex-col transition-all duration-200 ${
                mobileSheetExpanded
                  ? (isMatchFullPane ? "h-[calc(100dvh-56px)] rounded-t-none border-t-0" : "h-[60vh]")
                  : "h-[54px]"
              }`}
            >
              {/* 抽屜把手列 */}
              <button
                onClick={() => {
                  if (isMatchFullPane && mobileSheetExpanded) {
                    setMatchMapOpen(true);
                    setMobileSheetExpanded(false);
                  } else {
                    setMobileSheetExpanded((v) => !v);
                  }
                }}
                className="w-full px-4 py-3 flex items-center justify-between bg-[#F8FAFC] border-b border-slate-200 rounded-t-2xl shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-8 h-1 rounded-full bg-[#46237F]/50 inline-block shrink-0"></span>
                  <span className="text-xs font-extrabold text-slate-900 truncate">
                    {moduleTitles[activeModule]}
                    {selectedBooth && (activeModule === "explore" || activeModule === "match")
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
                <div className={`flex-1 overflow-y-auto p-4 ${isMatchFullPane ? "bg-[#F5F7FA]" : "bg-white"}`}>
                  {renderActivePanel()}
                </div>
              )}
            </section>
          </div>
        );
      })()}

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
