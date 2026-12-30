// ============================================================================
// InteractiveMap.jsx — 極簡純粹的「互動平面圖主軸」畫布
// 上方不再塞任何雜亂篩選條，全部交給五大模組側欄管理，讓展場平面圖最大化呈現！
// ============================================================================

window.InteractiveMap = function InteractiveMap({
  floor,
  lang,
  activeModule,
  booths,
  pillars,
  events,
  activeDomain,
  activeRoute,
  selectedBoothId,
  mobileSheetExpanded,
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
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const viewportRef = useRef(null);

  const fitToViewport = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth || 800;
    const vh = vp.clientHeight || 600;
    const fitScale = Math.min((vw - 24) / 1260, (vh - 24) / 891, 1.0);
    setZoom(Math.max(0.26, +fitScale.toFixed(2)));
    setPan({ x: 0, y: 0 });
  };

  // 【React 教學重點：自動 Spotlight 鏡頭聚焦（Fly-to）】
  // 計算目標攤位中心點，並自動判斷「手機版下方抽屜是否展開」：
  // 展開時把聚焦點往上移到螢幕上方可視視窗正中央（避開下方抽屜遮擋）！
  const focusOnBooth = (targetBooth) => {
    const vp = viewportRef.current;
    if (!vp || !targetBooth) return;
    if (!(targetBooth.w > 0 && targetBooth.h > 0)) {
      fitToViewport();
      return;
    }
    const vw = vp.clientWidth || window.innerWidth || 800;
    const vh = vp.clientHeight || window.innerHeight || 600;
    const isMobile = window.innerWidth < 768;

    const targetZoom = isMobile ? 0.92 : 1.15;
    const bx = (targetBooth.x || 0) + (targetBooth.w || 40) / 2;
    const by = (targetBooth.y || 0) + (targetBooth.h || 30) / 2;

    // 手機抽屜展開佔下方 60vh，因此可視地圖區為上方 40%（中心約在 20% 高度處）
    const targetScreenY = isMobile && mobileSheetExpanded ? vh * 0.2 : vh * 0.5;
    const nextPanX = (630 - bx) * targetZoom;
    const nextPanY = (targetScreenY - vh / 2) + (445.5 - by) * targetZoom;

    setZoom(targetZoom);
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!selectedBoothId) fitToViewport();
    }, 40);
    window.addEventListener("resize", fitToViewport);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", fitToViewport);
    };
  }, [floor]);

  // 每當選中的攤位改變（無論從地圖點、清單點、路線點或論壇「看場地」點），自動飛向 Spotlight！
  useEffect(() => {
    if (!selectedBoothId) return;
    const target = (booths || []).find((b) => b.id === selectedBoothId);
    if (target) {
      const t = setTimeout(() => focusOnBooth(target), 50);
      return () => clearTimeout(t);
    }
  }, [selectedBoothId, floor, mobileSheetExpanded, booths]);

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

  const mapImgSrc = floor === "4F" ? "./assets/floorplan_4F_2027_clean.png" : "./assets/floorplan_1F_2027_clean.png";
  const showTourMarks = activeModule === "tour";
  const selectedIsMapped = Boolean(
    selectedBoothId && (booths || []).some((b) => b.id === selectedBoothId && b.w > 0 && b.h > 0)
  );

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
      <div className="absolute top-3 left-3 z-20 px-3 py-1 rounded-full bg-white/95 border border-slate-200 text-[11.5px] font-extrabold text-[#2A1B4D] pointer-events-none shadow-sm">
        🏢 {floor} {isEn ? "Hall Floorplan" : "展場平面圖"}
      </div>

      {/* 統一比例尺 1260 x 891 底圖與互動攤位層 */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
          width: "1260px",
          height: "891px",
          maxWidth: "none",
          transition: isDragging ? "none" : "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative shadow-[0_12px_36px_rgba(15,23,42,0.12)] rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0"
      >
        <img
          src={mapImgSrc}
          alt={`${floor} Floorplan`}
          draggable="false"
          className="w-full h-full object-contain pointer-events-none block"
        />

        {/* Spotlight 柔和聚光遮罩（淺色版輕量壓暗 20%，讓選中攤位清晰跳出又不陰暗） */}
        {selectedIsMapped && (
          <div className="absolute inset-0 bg-slate-900/20 pointer-events-none z-[25] transition-opacity duration-300" />
        )}

        {(booths || [])
          .filter((b) => {
            if (!(b.w > 0 && b.h > 0)) return false;
            if (b.item_type === "facility" && !b.always_visible) {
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

            const bgColor = b.color_bg || (isFacility ? "#E2E8F0" : "#DBEAFE");
            const borderColor = b.color_border || (isFacility ? "#475569" : "#1D4ED8");
            const textColor = "#0F172A";
            const minDim = Math.min(b.w || 40, b.h || 40);
            const fontSizePx = minDim < 32 ? 8.5 : (minDim < 46 ? 10 : (minDim < 70 ? 11.5 : 13));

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
                  borderColor: isSelected ? "#F59E0B" : (routeNum ? "#F59E0B" : borderColor),
                  color: textColor,
                  opacity: isSelected ? 1 : (selectedIsMapped ? 0.45 : (hasFilter && !matched ? 0.22 : 0.94)),
                }}
                className={`absolute rounded-[2px] border-[1.5px] flex flex-col items-center justify-center px-0.5 text-center transition-all cursor-pointer ${isSelected
                    ? "z-40 booth-pulse scale-[1.03] ring-4 ring-yellow-300/75 shadow-xl"
                    : routeNum
                      ? "z-30 shadow-lg ring-2 ring-amber-400/85"
                      : isFacility
                        ? "z-15 hover:brightness-95 hover:z-30"
                        : "z-20 hover:brightness-95 hover:shadow-md hover:z-30"
                  }`}
                title={`${b.display_name}${b.booth_count ? `（${b.booth_count} 攤）` : ""}｜${isEn ? b.company_en : b.company_zh}`}
              >
                {/* Spotlight 浮動定位標記 */}
                {isSelected && (
                  <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-yellow-300 text-slate-950 text-[10px] font-black whitespace-nowrap shadow-lg border border-slate-900 animate-bounce pointer-events-none">
                    📍 {isEn ? b.display_name_en : b.display_name}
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
                <span
                  style={{ fontSize: `${fontSizePx}px`, lineHeight: 1.15 }}
                  className="font-extrabold tracking-tight break-words line-clamp-2 pointer-events-none"
                >
                  {isEn ? b.display_name_en : b.display_name}
                </span>
              </button>
            );
          })}

        {/* 展館結構柱位層（與 CAD / PPTX 完全一致，壓在一般攤位最上層且不擋滑鼠點擊） */}
        {(pillars || []).map((p, idx) => (
          <div
            key={`pillar-${floor}-${idx}`}
            style={{
              left: `${p[0]}px`,
              top: `${p[1]}px`,
              width: `${p[2]}px`,
              height: `${p[3]}px`,
            }}
            className="absolute bg-[#1E293B] pointer-events-none z-[24]"
            aria-hidden="true"
          />
        ))}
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
