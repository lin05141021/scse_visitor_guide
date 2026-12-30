// ============================================================================
// App.jsx — 2027 智慧城市展｜五大模組化動態導覽總控（v2 清爽重構版）
// ============================================================================
// 架構設計：
//   1. activeModule === null  → 顯示專屬封面頁 (LandingCover)
//   2. activeModule 有值時     → 顯示極簡頂部列 (TopNav) ＋ 互動平面圖主軸 (InteractiveMap)
//      ＋ 響應式模組面板：網頁版右側固定側欄 (md:w-[390px])／手機版下方可收合升起抽屜 (Bottom Sheet)
//   3. 五大獨立模組互不干擾：explore(自由探索) / tour(主題導覽) / match(AI媒合) / events(論壇活動) / info(觀展須知)
// ============================================================================

const { useState, useEffect, useMemo, useRef } = React;
const FAV_STORAGE_KEY = "scse2027_visitor_favorites_v1";
const MODULE_ORDER = ["explore", "tour", "match", "events", "info"];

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
  // 全站轉場編舞狀態：從封面翻頁展開後的「大平面圖漸縮 → 右側欄展開」、模組方向滑動、返回封面淡出
  const [coverEntrancePhase, setCoverEntrancePhase] = useState("idle"); // "idle" | "pre"
  const [panelAnimCls, setPanelAnimCls] = useState("vg-panel-stage--reveal");
  const [isExitingToCover, setIsExitingToCover] = useState(false);
  const transitionTimersRef = useRef([]);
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

  const clearTransitionTimers = () => {
    transitionTimersRef.current.forEach((t) => clearTimeout(t));
    transitionTimersRef.current = [];
  };

  useEffect(() => () => clearTransitionTimers(), []);

  const handleEnterModule = (modId, opts = {}) => {
    clearTransitionTimers();

    // 返回封面海報：先柔和淡出微縮再接回封面頁，消除硬切感
    if (!modId) {
      const prefersReduced =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.VisitorTracker?.track("cover_return", {
        module: "cover",
        floor,
        lang,
        target_id: "cover",
        target_name: "cover",
      });
      try {
        window.history.pushState({ module: null }, "", window.location.pathname);
      } catch { }
      if (prefersReduced) {
        setActiveModule(null);
        setMobileSheetExpanded(false);
        return;
      }
      setIsExitingToCover(true);
      const tBack = setTimeout(() => {
        setActiveModule(null);
        setIsExitingToCover(false);
        setMobileSheetExpanded(false);
      }, 240);
      transitionTimersRef.current.push(tBack);
      return;
    }

    const fromCover = Boolean(opts && opts.fromCover);
    const prevIdx = MODULE_ORDER.indexOf(activeModule);
    const nextIdx = MODULE_ORDER.indexOf(modId);

    if (fromCover) {
      // 編舞第 3 拍：先以全幅大平面圖無縫接住書頁放大層，120ms 後平滑漸縮平面圖並由右側展開側欄！
      setIsExitingToCover(false);
      setCoverEntrancePhase("pre");
      setPanelAnimCls("vg-panel-stage--reveal");
      setActiveModule(modId);
      setMobileSheetExpanded(false);
      if (modId === "match") {
        setMatchMapOpen(true);
      }
      const tSettle = setTimeout(() => {
        setCoverEntrancePhase("idle");
        if (modId === "match") {
          setMatchMapOpen(false);
        }
        setMobileSheetExpanded(modId !== "explore");
      }, modId === "match" ? 170 : 120);
      transitionTimersRef.current.push(tSettle);
    } else {
      // 內頁五大模組互切：依頁籤左右順序套用方向感知滑動轉場
      setCoverEntrancePhase("idle");
      setIsExitingToCover(false);
      if (prevIdx >= 0 && nextIdx >= 0 && prevIdx !== nextIdx) {
        setPanelAnimCls(nextIdx > prevIdx ? "vg-panel-stage--right" : "vg-panel-stage--left");
      } else {
        setPanelAnimCls("vg-panel-stage--reveal");
      }
      setActiveModule(modId);
      if (modId === "match") {
        setMatchMapOpen(false);
      }
      setMobileSheetExpanded(modId !== "explore");
    }

    window.VisitorTracker?.track("module_enter", {
      module: modId,
      floor,
      lang,
      target_id: modId,
      target_name: modId,
    });
    try {
      // 保留瀏覽器上一頁返回封面能力，同時維持乾淨網址（避免按 F5 重新整理時卡在內頁看不到封面）
      window.history.pushState({ module: modId }, "", window.location.pathname);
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
  const isCoverPreEnter = coverEntrancePhase === "pre";
  return (
    <div className={`h-screen flex flex-col bg-[#F1F5FA] text-slate-900 overflow-hidden relative app-workspace-enter ${isExitingToCover ? "is-exiting-to-cover" : ""}`}>
      <window.TopNav
        lang={lang}
        floor={floor}
        activeModule={activeModule}
        preEnter={isCoverPreEnter}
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

      {/* 主工作區：左平面圖平滑收合至左側 ↔ 右側 AI 媒合雙欄平滑向左展開 */}
      {(() => {
        const isMatchMode = activeModule === "match";
        const isMatchFullPane = isMatchMode && !matchMapOpen;
        return (
          <div className="vg-workspace">
            {/* 桌機版最左側停靠條：當平面圖收合至左側時顯示，點一下平面圖即由左側滑出展開 */}
            <button
              type="button"
              onClick={() => setMatchMapOpen(true)}
              className={`vg-map-rail ${isMatchFullPane ? "is-visible" : ""}`}
              title={isEn ? "Slide Open Floorplan" : "由左側展開互動平面圖"}
              aria-label={isEn ? "Expand floorplan" : "展開平面圖"}
            >
              <span className="vg-map-rail__arrow">›</span>
              <span className="vg-map-rail__label">
                {isEn ? "FLOORPLAN" : "展開平面圖"}
              </span>
            </button>

            {/* 左側／背景主軸：互動平面圖（桌機向左收合；手機 AI 媒合滑入時柔和左退微縮） */}
            <div className={`vg-map-pane ${isMatchFullPane ? "is-collapsed" : ""} ${isMatchMode && !matchMapOpen && !isCoverPreEnter ? "is-mobile-receded" : ""}`}>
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
                mapCollapsed={isMatchFullPane}
                searchQuery={searchQuery}
                favorites={favorites}
                visitedIds={visitedIds}
                onSelectBooth={handleSelectBoothOnMap}
              />
            </div>

            {/* 網頁版：右側面板（翻開書頁後自右平滑展開；AI 媒合收合地圖時向左展開佔滿） */}
            <aside className={`vg-side-pane ${isCoverPreEnter ? "is-entering-collapsed" : ""} ${!isCoverPreEnter && isMatchFullPane ? "is-expanded" : ""}`}>
              {/* AI 媒合開啟平面圖指引時，貼在左右交界線上的「◀ 收合平面圖」把柄 */}
              {isMatchMode && matchMapOpen && !isCoverPreEnter && (
                <button
                  type="button"
                  onClick={() => setMatchMapOpen(false)}
                  className="vg-seam-collapse-btn"
                  title={isEn ? "Collapse floorplan to left" : "將平面圖向左收合，展開 AI 雙欄對話"}
                  aria-label={isEn ? "Collapse floorplan" : "收合平面圖"}
                >
                  <span style={{ fontSize: "12px", fontWeight: 900 }}>‹</span>
                  <span className="vg-seam-collapse-btn__label">
                    {isEn ? "HIDE MAP" : "收合平面圖"}
                  </span>
                </button>
              )}
              <div className={`flex-1 overflow-y-auto ${isMatchFullPane ? "p-5 lg:p-6" : "p-5"}`}>
                <div key={`pane-${activeModule}`} className={panelAnimCls}>
                  {renderActivePanel()}
                </div>
              </div>
            </aside>

            {/* 手機版：AI 媒合水平左右滑出／滑入抽屜（始終掛載，確保切進／切出 AI 媒合皆平滑橫向推拉） */}
            <section className={`md:hidden vg-mobile-match-drawer ${(!isMatchMode || matchMapOpen || isCoverPreEnter) ? "is-slid-away" : ""}`}>
              {isMatchMode && (
                <div key={`m-match-${activeModule}`} className={`flex-1 overflow-y-auto p-4 ${panelAnimCls}`}>
                  {renderActivePanel()}
                </div>
              )}
            </section>
            {isMatchMode && matchMapOpen && !isCoverPreEnter && (
              <button
                type="button"
                onClick={() => setMatchMapOpen(false)}
                className="md:hidden vg-mobile-reopen-tab"
                aria-label={isEn ? "Back to AI Matchmaking" : "返回 AI 媒合"}
              >
                {isEn ? "AI MATCH" : "‹ 返回 AI 媒合"}
              </button>
            )}

            {/* 其他四大模組手機版：全 GPU translateY 阻尼絲滑升起／收合底部抽屜 Bottom Sheet */}
            <section
              className={`md:hidden fixed inset-x-0 bottom-0 z-40 bg-white border-t-2 border-[#46237F]/70 rounded-t-2xl shadow-[0_-10px_30px_rgba(15,23,42,0.16)] flex flex-col vg-mobile-sheet ${
                (isMatchMode || isCoverPreEnter) ? "is-entering-hidden" : ""
              } ${
                (!isMatchMode && !isCoverPreEnter && mobileSheetExpanded) ? "is-expanded" : ""
              }`}
            >
              <button
                onClick={() => setMobileSheetExpanded((v) => !v)}
                className="w-full h-[56px] px-4 flex items-center justify-between bg-[#F8FAFC] border-b border-slate-200 rounded-t-2xl shrink-0 active:bg-slate-100 transition-colors"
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
                <span className="text-[11px] font-bold text-[#46237F] shrink-0 flex items-center gap-1">
                  <span>{mobileSheetExpanded ? (isEn ? "Collapse" : "收合看地圖") : (isEn ? "Expand" : "展開內容")}</span>
                  <span className="vg-mobile-sheet__chevron">▲</span>
                </span>
              </button>
              <div className="flex-1 overflow-y-auto p-4 bg-white vg-mobile-sheet__body">
                {!isMatchMode && (
                  <div key={`m-pane-${activeModule}`} className={panelAnimCls}>
                    {renderActivePanel()}
                  </div>
                )}
              </div>
            </section>
          </div>
        );
      })()}

      {/* 輕量浮動提示條 */}
      {toastMsg && (
        <div
          key={toastMsg}
          className="fixed top-14 left-1/2 z-50 px-4 py-1.5 rounded-full bg-[#2A1B4D] text-white text-xs font-bold shadow-lg border border-purple-300/40 vg-toast-pop"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
