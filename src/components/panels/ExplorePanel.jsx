// ============================================================================
// ExplorePanel.jsx — 模組 1：🗺️ 自由探索（只呈現 Guidebook 資訊 ＋ 該攤位活動名稱）
// 依需求移除媒合按鈕、筆記與收藏功能，讓「自由探索」極致純粹清爽！
// ============================================================================

window.ExplorePanel = function ExplorePanel({
  lang,
  floor,
  booths,
  domains,
  events,
  selectedBooth,
  activeDomain,
  searchQuery,
  onSearchChange,
  onSelectDomain,
  onSelectBooth,
  onJumpToEventsModule,
  onLocateEvent,
}) {
  const isEn = lang === "en";
  const allEvents = events || [];

  // ── 狀態 A：已點擊平面圖上的某個攤位 → 顯示該攤位 Guidebook 資訊 ＋ 活動名稱 ──
  if (selectedBooth) {
    const isFacility = selectedBooth.item_type === "facility";
    const directEvents = allEvents.filter(
      (ev) =>
        ev.floor === selectedBooth.floor &&
        (ev.location === selectedBooth.booth_no || ev.location === selectedBooth.display_name)
    );
    const directIds = new Set(directEvents.map((e) => e.id));
    const relatedEvents = allEvents
      .filter(
        (ev) =>
          !directIds.has(ev.id) &&
          (ev.domain === selectedBooth.domain || ev.floor === selectedBooth.floor)
      )
      .slice(0, 3);

    return (
      <div className="space-y-4">
        {/* 返回列表小按鈕 */}
        <button
          onClick={() => onSelectBooth(null)}
          className="text-xs font-bold text-slate-400 hover:text-teal-300 flex items-center gap-1 transition"
        >
          ← {isEn ? "Back to Search & Directory" : "返回搜尋與領域篩選"}
        </button>

        {/* 廠商基本標題（Guidebook 抬頭） */}
        <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 space-y-1.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-sky-500 text-slate-950">
              {selectedBooth.floor} • {selectedBooth.booth_no}
            </span>
            <span
              className="px-2 py-0.5 rounded-md text-[11px] font-bold"
              style={{
                backgroundColor: isFacility ? "#CBD5E1" : selectedBooth.color_bg || "#3B82F6",
                color: "#000000",
              }}
            >
              {isEn ? selectedBooth.domain_en || selectedBooth.domain : selectedBooth.domain}
            </span>
            {!isFacility && selectedBooth.booth_count && (
              <span className="text-[11px] text-slate-400 font-semibold">
                {selectedBooth.booth_count} {isEn ? "Booths" : "攤"}
              </span>
            )}
          </div>
          <h2 className="text-lg font-extrabold text-white leading-snug">
            {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
          </h2>
          <p className="text-xs text-slate-400">
            {isEn ? selectedBooth.company_en : selectedBooth.company_zh}
          </p>
        </div>

        {/* Guidebook 展示簡介 */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-extrabold text-teal-400 uppercase tracking-wider">
            📖 {isEn ? "Guidebook Profile" : "大會手冊展示介紹"}
          </h3>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed bg-slate-800/50 p-3 rounded-xl border border-slate-800">
            {isEn ? selectedBooth.intro_en : selectedBooth.intro_zh}
          </p>
        </section>

        {/* Guidebook 重點展品 */}
        {(selectedBooth.product_zh || selectedBooth.product_en) && (
          <section className="space-y-1.5">
            <h3 className="text-xs font-extrabold text-sky-400 uppercase tracking-wider">
              🧩 {isEn ? "Featured Products" : "重點展品與方案"}
            </h3>
            <div className="text-xs text-slate-200 bg-slate-800/50 p-3 rounded-xl border border-slate-800">
              {isEn ? selectedBooth.product_en : selectedBooth.product_zh}
            </div>
          </section>
        )}

        {/* Guidebook 官方網站 / 展示影片（僅保留純手冊公開連結） */}
        {(selectedBooth.website || selectedBooth.video_url) && (
          <div className="flex gap-2">
            {selectedBooth.website && (
              <a
                href={selectedBooth.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition"
              >
                🌐 {isEn ? "Official Website" : "官方網站"} ↗
              </a>
            )}
            {selectedBooth.video_url && (
              <a
                href={selectedBooth.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-bold text-xs transition"
              >
                🎬 {isEn ? "Showcase Video" : "展示影片"} ↗
              </a>
            )}
          </div>
        )}

        {/* 該攤位／相關活動名稱（精簡好讀，不堆滿複雜按鈕） */}
        <section className="space-y-2 pt-1 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-rose-400 uppercase tracking-wider">
              📅 {directEvents.length > 0
                ? isEn ? "Sessions at This Booth" : "本攤位／場地活動"
                : isEn ? "Related Floor Sessions" : "同區推薦論壇活動"}
            </h3>
            <button
              onClick={onJumpToEventsModule}
              className="text-[11px] font-bold text-teal-300 hover:text-teal-200"
            >
              {isEn ? "All Events →" : "前往論壇活動 →"}
            </button>
          </div>

          <div className="space-y-2">
            {(directEvents.length > 0 ? directEvents : relatedEvents).map((ev) => (
              <div
                key={ev.id}
                className="p-2.5 rounded-xl bg-slate-800/70 border border-slate-700/80 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-sky-300">
                    {ev.date} {ev.start_time}-{ev.end_time}
                  </span>
                  <span className="text-slate-400">📍 {ev.floor} {ev.location}</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                </div>
                {directEvents.length === 0 && (
                  <button
                    onClick={() => onLocateEvent(ev.floor, ev.location)}
                    className="text-[11px] font-bold text-sky-300 hover:text-sky-200 pt-0.5"
                  >
                    📍 {isEn ? "Locate stage on map" : "在地圖定位此活動"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // ── 狀態 B：尚未點選攤位 → 顯示乾淨的搜尋、領域篩選與該樓層「參展廠商」名錄（不含公設） ──
  const exhibitorsOnly = (booths || []).filter((b) => b.item_type === "exhibitor");
  const floorDomains = Array.from(new Set(exhibitorsOnly.map((b) => b.domain)));
  const q = (searchQuery || "").trim().toLowerCase();
  const filteredBooths = exhibitorsOnly.filter((b) => {
    if (activeDomain && b.domain !== activeDomain) return false;
    if (q) {
      const hay = `${b.display_name} ${b.display_name_en} ${b.company_zh} ${b.company_en} ${b.booth_no} ${b.domain} ${b.product_zh}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-3.5">
      <div>
        <h2 className="text-sm font-extrabold text-white">
          🗺️ {isEn ? `Free Explore (${floor})` : `自由探索（${floor} 展館）`}
        </h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {isEn
            ? "Tap any block on the floorplan, or search below to inspect exhibitor Guidebook profiles."
            : "點擊地圖上任一攤位，或由下方搜尋與領域篩選，即可查閱大會手冊介紹與活動名稱。"}
        </p>
      </div>

      {/* 搜尋框 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={isEn ? "Search exhibitor, booth no., keyword..." : "搜尋廠商名稱、攤位號、產品關鍵字..."}
          className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:outline-none text-xs text-white placeholder-slate-500"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* 領域篩選膠囊 */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => onSelectDomain("")}
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
            !activeDomain
              ? "bg-white text-slate-950 border-white"
              : "bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500"
          }`}
        >
          {isEn ? "All" : "全部領域"}
        </button>
        {floorDomains.map((dom) => {
          const dm = domains?.[dom] || { bg: "#64748B", en: dom };
          const active = activeDomain === dom;
          return (
            <button
              key={dom}
              onClick={() => onSelectDomain(active ? "" : dom)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1.5 transition ${
                active
                  ? "bg-slate-100 text-slate-950 border-white"
                  : "bg-slate-800 text-slate-200 border-slate-700 hover:border-slate-500"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dm.bg }}></span>
              <span>{isEn ? dm.en : dom}</span>
            </button>
          );
        })}
      </div>

      {/* 攤位速覽清單 */}
      <div className="space-y-1.5 pt-1">
        <div className="text-[11px] font-bold text-slate-400">
          {isEn ? `Exhibitors (${filteredBooths.length})` : `${floor} 參展商清單 (${filteredBooths.length})`}
        </div>
        {filteredBooths.map((b) => (
          <button
            key={b.id}
            onClick={() => onSelectBooth(b)}
            className="w-full text-left p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-teal-500/50 transition flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10.5px] font-black text-sky-300">{b.booth_no}</span>
                <span className="text-xs font-extrabold text-white truncate">
                  {isEn ? b.display_name_en : b.display_name}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {isEn ? b.company_en : b.company_zh}
              </div>
            </div>
            <span className="text-xs text-slate-500 shrink-0">›</span>
          </button>
        ))}
      </div>
    </div>
  );
};
