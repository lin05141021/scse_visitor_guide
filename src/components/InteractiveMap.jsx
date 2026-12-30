// ============================================================================
// InteractiveMap.jsx — 極簡純粹的「互動平面圖主軸」畫布
// 上方不再塞任何雜亂篩選條，全部交給五大模組側欄管理，讓展場平面圖最大化呈現！
// ============================================================================

window.InteractiveMap = function InteractiveMap({
  floor,
  lang,
  activeModule,
  booths,
  events,
  activeDomain,
  activeRoute,
  selectedBoothId,
  mobileSheetExpanded,
  mapCollapsed,
  searchQuery,
  favorites,
  visitedIds,
  onSelectBooth,
}) {
  const { useState, useRef, useMemo, useEffect } = React;
  const isEn = lang === "en";

  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizingLayout, setIsResizingLayout] = useState(false);
  const [floorAnimCls, setFloorAnimCls] = useState("");
  const prevFloorRef = useRef(floor);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const viewportRef = useRef(null);
  const selectedIdRef = useRef(selectedBoothId);
  const boothsRef = useRef(booths);
  const mobileSheetRef = useRef(mobileSheetExpanded);
  const activeModuleRef = useRef(activeModule);
  selectedIdRef.current = selectedBoothId;
  boothsRef.current = booths;
  mobileSheetRef.current = mobileSheetExpanded;
  activeModuleRef.current = activeModule;

  const fitToViewport = (sheetExpandedOverride) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth || 800;
    const vh = vp.clientHeight || 600;
    if (vw < 40 || vh < 40) return;
    const isMobile = window.innerWidth < 768;
    const sheetOpen =
      typeof sheetExpandedOverride === "boolean"
        ? sheetExpandedOverride
        : Boolean(mobileSheetRef.current);
    const hasBottomSheet = isMobile && activeModuleRef.current !== "match";

    if (hasBottomSheet && sheetOpen) {
      // 手機版下方抽屜展開（約佔下方 62vh，上限 520px）：
      // 將平面圖平滑縮小並上移至上方可視視窗正中央，形成「大圖漸縮退讓給抽屜」的精緻手感！
      const sheetH = Math.min(window.innerHeight * 0.62, 520);
      const availH = Math.max(150, vh - sheetH);
      const fitScale = Math.min((vw - 20) / 1260, (availH - 18) / 891, 1.0);
      setZoom(Math.max(0.22, +fitScale.toFixed(3)));
      setPan({ x: 0, y: Math.round(-sheetH / 2) });
      return;
    }

    if (hasBottomSheet) {
      // 手機版下方僅留 56px 抽屜標題列：輕微上移 26px 居中，與書頁展開層像素對齊
      const availH = Math.max(180, vh - 56);
      const fitScale = Math.min((vw - 20) / 1260, (availH - 18) / 891, 1.0);
      setZoom(Math.max(0.24, +fitScale.toFixed(3)));
      setPan({ x: 0, y: -26 });
      return;
    }

    const fitScale = Math.min((vw - 28) / 1260, (vh - 28) / 891, 1.0);
    setZoom(Math.max(0.24, +fitScale.toFixed(3)));
    setPan({ x: 0, y: 0 });
  };

  // 【React 教學重點：自動 Spotlight 鏡頭聚焦（Fly-to）】
  // 計算目標攤位中心點，並自動判斷「手機版下方抽屜是否展開」：
  // 展開時把聚焦點往上移到螢幕上方可視視窗正中央（避開下方抽屜遮擋）！
  const focusOnBooth = (targetBooth) => {
    const vp = viewportRef.current;
    if (!vp || !targetBooth) return;
    const vw = vp.clientWidth || window.innerWidth || 800;
    const vh = vp.clientHeight || window.innerHeight || 600;
    if (vw < 40 || vh < 40) return;
    const isMobile = window.innerWidth < 768;

    const targetZoom = isMobile ? 0.92 : 1.15;
    const bx = (targetBooth.x || 0) + (targetBooth.w || 40) / 2;
    const by = (targetBooth.y || 0) + (targetBooth.h || 30) / 2;

    // 手機抽屜展開佔下方 min(62vh, 520px)，將目標攤位精準置中於上方剩餘可視視窗
    const sheetH = isMobile && mobileSheetRef.current && activeModuleRef.current !== "match"
      ? Math.min(window.innerHeight * 0.62, 520)
      : (isMobile && activeModuleRef.current !== "match" ? 56 : 0);
    const targetScreenY = (vh - sheetH) / 2;
    const nextPanX = (630 - bx) * targetZoom;
    const nextPanY = (targetScreenY - vh / 2) + (445.5 - by) * targetZoom;

    setZoom(targetZoom);
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  };

  // 核心流暢度升級：透過 ResizeObserver 連續監聽容器寬高變化
  // 當「翻開書頁進入內頁 → 右側側欄展開」或「AI 媒合展開／收合平面圖」時，
  // 平面圖會隨容器寬度即時、無跳動地漸漸縮小與置中對齊！
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    fitToViewport();

    let rafId = 0;
    let settleTimer = 0;
    const onContainerResize = () => {
      if (mapCollapsed) return;
      setIsResizingLayout(true);
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const curSelId = selectedIdRef.current;
        if (curSelId) {
          const t = (boothsRef.current || []).find((b) => b.id === curSelId);
          if (t) focusOnBooth(t);
          else fitToViewport();
        } else {
          fitToViewport();
        }
      });
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => setIsResizingLayout(false), 180);
    };

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onContainerResize);
      ro.observe(vp);
    }
    window.addEventListener("resize", onContainerResize);
    return () => {
      if (ro) ro.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener("resize", onContainerResize);
    };
  }, [mapCollapsed]);

  // 1F ↔ 4F 切換時觸發輕量樓層升降動效（1F→4F 向上浮入、4F→1F 向下落入）
  useEffect(() => {
    if (prevFloorRef.current !== floor) {
      const cls = floor === "4F" ? "vg-floor-ascend" : "vg-floor-descend";
      prevFloorRef.current = floor;
      setFloorAnimCls(cls);
      const t = setTimeout(() => setFloorAnimCls(""), 460);
      return () => clearTimeout(t);
    }
  }, [floor]);

  // 每當選中的攤位改變或樓層／手機抽屜切換時，自動飛向 Spotlight 或重新置中適配寬度！
  useEffect(() => {
    if (mapCollapsed) return;
    if (selectedBoothId) {
      const target = (booths || []).find((b) => b.id === selectedBoothId);
      if (target) {
        const t1 = setTimeout(() => focusOnBooth(target), 40);
        const t2 = setTimeout(() => focusOnBooth(target), 520);
        return () => { clearTimeout(t1); clearTimeout(t2); };
      }
    } else {
      const t1 = setTimeout(() => fitToViewport(), 40);
      const t2 = setTimeout(() => fitToViewport(), 520);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [selectedBoothId, floor, activeModule, mobileSheetExpanded, mapCollapsed, booths]);

  // 有活動的攤位／舞台快查集合
  const locationsWithEvents = useMemo(() => {
    const s = new Set();
    (events || []).forEach((ev) => {
      if (ev.floor === floor && ev.location) s.add(ev.location.trim());
    });
    return s;
  }, [events, floor]);

  // 主題導覽路線編號對應（僅於主題導覽模組或啟用路線時顯示 ①②③④）
  const routeOrderMap = useMemo(() => {
    const map = new Map();
    if (activeModule === "tour" && activeRoute && Array.isArray(activeRoute.stops)) {
      activeRoute.stops.forEach((s, idx) => map.set(s.id, idx + 1));
    }
    return map;
  }, [activeModule, activeRoute]);

  const isBoothHighlighted = (b) => {
    if (activeModule === "explore") {
      const q = (searchQuery || "").trim().toLowerCase();
      if (q) {
        const hay = `${b.display_name} ${b.display_name_en} ${b.company_zh} ${b.company_en} ${b.booth_no} ${b.domain} ${b.product_zh}`.toLowerCase();
        return hay.includes(q);
      }
      if (activeDomain) return b.domain === activeDomain;
    }
    if (activeModule === "tour" && activeRoute) {
      return routeOrderMap.has(b.id);
    }
    return true;
  };

  const hasFilter =
    (activeModule === "explore" && Boolean(activeDomain || (searchQuery || "").trim())) ||
    (activeModule === "tour" && Boolean(activeRoute));

  const handlePointerStart = (clientX, clientY, target) => {
    if (target.closest("[data-booth-node='true']")) return;
    setIsDragging(true);
    dragStartRef.current = { x: clientX, y: clientY, panX: pan.x, panY: pan.y };
  };
  const handlePointerMove = (clientX, clientY) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (clientY - dragStartRef.current.y),
    });
  };
  const handlePointerEnd = () => setIsDragging(false);

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((z) => Math.max(0.25, Math.min(2.6, +(z + delta).toFixed(2))));
  };

  const mapImgSrc = floor === "4F" ? "./assets/clean_base_4F.png" : "./assets/clean_base_1F.png";
  const showTourMarks = activeModule === "tour";

  return (
    <div
      ref={viewportRef}
      onMouseDown={(e) => handlePointerStart(e.clientX, e.clientY, e.target)}
      onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
      onMouseUp={handlePointerEnd}
      onMouseLeave={handlePointerEnd}
      onTouchStart={(e) => e.touches.length === 1 && handlePointerStart(e.touches[0].clientX, e.touches[0].clientY, e.target)}
      onTouchMove={(e) => e.touches.length === 1 && isDragging && handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)}
      onTouchEnd={handlePointerEnd}
      onWheel={handleWheel}
      className={`flex-1 relative overflow-hidden flex items-center justify-center select-none touch-none bg-[#EDF2F8] ${isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
    >
      {/* 左上角極簡樓層浮動徽章（淺色白卡） */}
      <div
        key={`badge-${floor}`}
        className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full bg-white/95 backdrop-blur border border-slate-200 text-[11.5px] font-extrabold text-[#2A1B4D] pointer-events-none shadow-sm vg-list-enter"
      >
        🏢 {floor} {isEn ? "Hall Floorplan" : "展場平面圖"}
      </div>

      {/* 統一比例尺 1260 x 891 底圖與互動攤位層（外層負責縮放位移，內層負責樓層升降動效） */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
          width: "1260px",
          height: "891px",
          maxWidth: "none",
          transition: isDragging
            ? "none"
            : isResizingLayout
              ? "transform 0.14s linear"
              : "transform 0.52s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative shrink-0 will-change-transform"
      >
        <div
          key={`floor-canvas-${floor}`}
          className={`relative w-full h-full shadow-[0_12px_36px_rgba(15,23,42,0.12)] rounded-xl overflow-hidden border border-slate-200 bg-white ${floorAnimCls}`}
        >
          <img
            src={mapImgSrc}
            alt={`${floor} Floorplan`}
            draggable="false"
            className="w-full h-full object-contain pointer-events-none block"
          />

          {/* Spotlight 柔和聚光遮罩（淺色版輕量壓暗 22%，讓選中攤位清晰跳出又不陰暗） */}
          {selectedBoothId && (
            <div className="absolute inset-0 bg-slate-900/22 pointer-events-none z-[25] transition-opacity duration-300" />
          )}

          {(booths || [])
            .filter((b) => {
              if (b.item_type === "facility") {
                return activeModule === "info" || activeModule === "events";
              }
              return true;
            })
            .map((b) => {
              const matched = isBoothHighlighted(b);
              const isSelected = selectedBoothId === b.id;
              const isFacility = b.item_type === "facility";
              const hasEvent = locationsWithEvents.has(b.booth_no) || locationsWithEvents.has(b.display_name);
              const isFav = showTourMarks && (favorites || []).includes(b.id);
              const isVisited = showTourMarks && (visitedIds || []).includes(b.id);
              const routeNum = routeOrderMap.get(b.id);

              const bgColor = isFacility ? "#CBD5E1" : b.color_bg || "#3B82F6";
              const textColor = isFacility ? "#0F172A" : "#000000";

              return (
                <button
                  key={b.id}
                  data-booth-node="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectBooth(b);
                  }}
                  style={{
                    left: `${b.x}px`,
                    top: `${b.y}px`,
                    width: `${b.w}px`,
                    height: `${b.h}px`,
                    backgroundColor: bgColor,
                    color: textColor,
                    opacity: isSelected ? 1 : (selectedBoothId ? 0.45 : (hasFilter && !matched ? 0.18 : 0.93)),
                  }}
                  className={`absolute rounded-md border-2 flex flex-col items-center justify-center p-0.5 text-center transition-all hover:scale-105 hover:z-30 cursor-pointer ${isSelected
                    ? "border-yellow-300 z-40 booth-pulse scale-110 ring-4 ring-yellow-300/60"
                    : routeNum
                      ? "border-amber-300 z-30 shadow-lg ring-2 ring-amber-400/80"
                      : isFacility
                        ? "border-slate-600 z-10"
                        : "border-white/90 z-20"
                    }`}
                  title={`${b.booth_no}｜${isEn ? b.company_en : b.company_zh}`}
                >
                  {/* Spotlight 浮動定位標記 */}
                  {isSelected && (
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-yellow-300 text-slate-950 text-[10px] font-black whitespace-nowrap shadow-lg border border-slate-900 animate-bounce pointer-events-none">
                      📍 {b.booth_no}
                    </span>
                  )}
                  {routeNum && (
                    <span className="absolute -top-3 -left-3 w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shadow-lg border-2 border-slate-950">
                      {routeNum}
                    </span>
                  )}
                  {hasEvent && (
                    <span className="absolute -top-2 -right-2 px-1 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black shadow border border-white">
                      📅
                    </span>
                  )}
                  {!routeNum && isVisited && (
                    <span className="absolute -top-2 -left-2 text-xs drop-shadow">✅</span>
                  )}
                  {!routeNum && !isVisited && isFav && (
                    <span className="absolute -top-2 -left-2 text-xs drop-shadow">⭐</span>
                  )}
                  <span className="font-extrabold text-[11px] leading-tight line-clamp-2">
                    {isEn ? b.display_name_en : b.display_name}
                  </span>
                  {!isFacility && (
                    <span className="text-[9px] font-bold opacity-80 leading-none mt-0.5">
                      {b.booth_no}
                    </span>
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* 右上角精簡縮放控制（淺色白底圓角按鈕） */}
      <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-20">
        <button
          onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.25).toFixed(2)))}
          className="w-8 h-8 rounded-lg bg-white/95 hover:bg-slate-50 border border-slate-200 text-slate-800 font-black text-sm shadow-sm"
          title={isEn ? "Zoom In" : "放大"}
        >
          ＋
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
          className="w-8 h-8 rounded-lg bg-white/95 hover:bg-slate-50 border border-slate-200 text-slate-800 font-black text-sm shadow-sm"
          title={isEn ? "Zoom Out" : "縮小"}
        >
          －
        </button>
        <button
          onClick={fitToViewport}
          className="w-8 h-8 rounded-lg bg-white/95 hover:bg-purple-50 border border-slate-200 text-[#46237F] font-extrabold text-[10.5px] shadow-sm"
          title={isEn ? "Fit Screen" : "全圖"}
        >
          {isEn ? "Fit" : "全圖"}
        </button>
      </div>
    </div>
  );
};
