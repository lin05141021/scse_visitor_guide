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
      <div key={`detail-${selectedBooth.id}`} className="space-y-5 vg-detail-enter">
        {/* 返回列表小按鈕 */}
        <button
          onClick={() => onSelectBooth(null)}
          className="text-xs font-bold text-slate-500 hover:text-[#46237F] flex items-center gap-1 transition"
        >
          ← {isEn ? "Back to Search & Directory" : "返回搜尋與領域篩選"}
        </button>

        {/* 廠商基本標題（無外框簡潔抬頭，以主視覺漸層底線收尾） */}
        <div className="pb-4 border-b border-slate-100 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#46237F] text-white">
              {selectedBooth.floor} • {selectedBooth.booth_no}
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
              style={{
                backgroundColor: isFacility ? "#E2E8F0" : selectedBooth.color_bg || "#BAE6FD",
                color: "#0F172A",
              }}
            >
              {isEn ? selectedBooth.domain_en || selectedBooth.domain : selectedBooth.domain}
            </span>
            {!isFacility && selectedBooth.booth_count && (
              <span className="text-[11px] text-slate-500 font-semibold">
                {selectedBooth.booth_count} {isEn ? "Booths" : "攤"}
              </span>
            )}
          </div>
          <h2 className="text-xl font-extrabold text-[#2A1B4D] leading-snug">
            {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
          </h2>
          <p className="text-xs text-slate-500">
            {isEn ? selectedBooth.company_en : selectedBooth.company_zh}
          </p>
        </div>

        {/* Guidebook 展示簡介（無外框、左側主視覺青綠細線） */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-extrabold text-[#00897B] tracking-wider flex items-center gap-2">
            <span className="w-1 h-3.5 rounded-full bg-[#00B08B] inline-block"></span>
            <span>{isEn ? "Guidebook Profile" : "大會手冊展示介紹"}</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pl-3">
            {isEn ? selectedBooth.intro_en : selectedBooth.intro_zh}
          </p>
        </section>

        {/* Guidebook 重點展品（無外框、左側主視覺青藍細線） */}
        {(selectedBooth.product_zh || selectedBooth.product_en) && (
          <section className="space-y-1.5">
            <h3 className="text-xs font-extrabold text-[#0277BD] tracking-wider flex items-center gap-2">
              <span className="w-1 h-3.5 rounded-full bg-[#00A0DF] inline-block"></span>
              <span>{isEn ? "Featured Products" : "重點展品與方案"}</span>
            </h3>
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed pl-3">
              {isEn ? selectedBooth.product_en : selectedBooth.product_zh}
            </div>
          </section>
        )}

        {/* Guidebook 官方網站 / 展示影片 */}
        {(selectedBooth.website || selectedBooth.video_url) && (
          <div className="flex gap-2.5 pt-1">
            {selectedBooth.website && (
              <a
                href={selectedBooth.website}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => window.VisitorTracker?.track("website_click", {
                  module: "explore",
                  floor: selectedBooth.floor,
                  lang,
                  target_id: selectedBooth.booth_no,
                  target_name: selectedBooth.display_name,
                  domain: selectedBooth.domain || "",
                })}
                className="flex-1 text-center px-3 py-2 rounded-full bg-[#F1F6FB] hover:bg-[#E3EFFA] text-[#0277BD] font-bold text-xs transition"
              >
                🌐 {isEn ? "Official Website" : "官方網站"} ↗
              </a>
            )}
            {selectedBooth.video_url && (
              <a
                href={selectedBooth.video_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => window.VisitorTracker?.track("video_click", {
                  module: "explore",
                  floor: selectedBooth.floor,
                  lang,
                  target_id: selectedBooth.booth_no,
                  target_name: selectedBooth.display_name,
                  domain: selectedBooth.domain || "",
                })}
                className="flex-1 text-center px-3 py-2 rounded-full bg-[#FDF2F8] hover:bg-[#FCE7F3] text-[#C8267E] font-bold text-xs transition"
              >
                🎬 {isEn ? "Showcase Video" : "展示影片"} ↗
              </a>
            )}
          </div>
        )}

        {/* 該攤位／相關活動名稱（無外框清單列） */}
        <section className="space-y-2 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#C8267E] tracking-wider flex items-center gap-2">
              <span className="w-1 h-3.5 rounded-full bg-[#C8267E] inline-block"></span>
              <span>
                {directEvents.length > 0
                  ? isEn ? "Sessions at This Booth" : "本攤位／場地活動"
                  : isEn ? "Related Floor Sessions" : "同區推薦論壇活動"}
              </span>
            </h3>
            <button
              onClick={onJumpToEventsModule}
              className="text-[11px] font-bold text-[#46237F] hover:underline"
            >
              {isEn ? "All Events →" : "前往論壇活動 →"}
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {(directEvents.length > 0 ? directEvents : relatedEvents).map((ev) => (
              <div key={ev.id} className="py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-[#00A0DF]">
                    {ev.date} {ev.start_time}-{ev.end_time}
                  </span>
                  <span className="text-slate-500">📍 {ev.floor} {ev.location}</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                  {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                </div>
                {directEvents.length === 0 && (
                  <button
                    onClick={() => onLocateEvent(ev.floor, ev.location)}
                    className="text-[11px] font-bold text-[#00897B] hover:underline pt-0.5"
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

  // ── 狀態 B：尚未點選攤位 → 無外框簡潔搜尋、領域篩選與該樓層參展商清單 ──
  const exhibitorsOnly = (booths || [])
    .filter((b) => b.item_type === "exhibitor")
    .slice()
    .sort((a, b) => {
      const ha = a.has_guidebook_copy ? 0 : 1;
      const hb = b.has_guidebook_copy ? 0 : 1;
      if (ha !== hb) return ha - hb;
      return (b.booth_count || 0) - (a.booth_count || 0);
    });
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
    <div key={`dir-${floor}`} className="space-y-4 vg-list-enter">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-extrabold text-[#2A1B4D]">
          {isEn ? `Free Explore (${floor})` : `自由探索（${floor} 展館）`}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isEn
            ? "Tap any block on the floorplan, or search below to inspect exhibitor Guidebook profiles."
            : "點擊地圖上任一攤位，或由下方搜尋與領域篩選，即可查閱大會手冊介紹與活動名稱。"}
        </p>
      </div>

      {/* 簡潔搜尋框 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
            window.VisitorTracker?.trackSearch(e.target.value, { module: "explore", floor, lang });
          }}
          placeholder={isEn ? "Search exhibitor, booth no., keyword..." : "搜尋廠商名稱、攤位號、產品關鍵字..."}
          className="w-full pl-8 pr-7 py-2 rounded-full bg-[#F4F7FB] border border-transparent focus:bg-white focus:border-[#00A0DF] focus:outline-none text-xs sm:text-sm text-slate-900 placeholder-slate-400 transition"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* 領域篩選膠囊（去重框改淡底膠囊） */}
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => onSelectDomain("")}
          className={`px-3 py-1 rounded-full text-[11.5px] font-bold transition ${
            !activeDomain
              ? "bg-[#46237F] text-white"
              : "bg-[#F4F7FB] text-slate-600 hover:bg-slate-200/70"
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
              onClick={() => {
                const nextDom = active ? "" : dom;
                onSelectDomain(nextDom);
                if (nextDom) {
                  window.VisitorTracker?.track("domain_filter", {
                    module: "explore",
                    floor,
                    lang,
                    target_id: nextDom,
                    target_name: nextDom,
                    domain: nextDom,
                  });
                }
              }}
              className={`px-3 py-1 rounded-full text-[11.5px] font-bold flex items-center gap-1.5 transition ${
                active
                  ? "bg-[#46237F] text-white"
                  : "bg-[#F4F7FB] text-slate-700 hover:bg-slate-200/70"
              }`}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dm.bg }}></span>
              <span>{isEn ? dm.en : dom}</span>
            </button>
          );
        })}
      </div>

      {/* 無外框參展商清單列 */}
      <div className="pt-1">
        <div className="text-[11.5px] font-bold text-slate-400 pb-1.5 border-b border-slate-100">
          {isEn ? `Exhibitors (${filteredBooths.length})` : `${floor} 參展商清單 (${filteredBooths.length})`}
        </div>
        <div className="divide-y divide-slate-100">
          {filteredBooths.map((b) => (
            <button
              key={b.id}
              onClick={() => onSelectBooth(b)}
              className="w-full text-left py-3 px-2 -mx-2 rounded-lg hover:bg-[#F5F8FC] transition flex items-center justify-between gap-2 group"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-[#00A0DF] font-mono shrink-0">{b.booth_no}</span>
                  <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#46237F] truncate transition">
                    {isEn ? b.display_name_en : b.display_name}
                  </span>
                  {b.has_guidebook_copy && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#E6F7F3] text-[#00897B] shrink-0">
                      {isEn ? "Profile" : "手冊簡介"}
                    </span>
                  )}
                  {b.video_url && (
                    <span className="text-[11px] shrink-0" title={isEn ? "Includes video" : "含展示影片"}>🎬</span>
                  )}
                </div>
                <div className="text-[11.5px] text-slate-500 truncate mt-0.5">
                  {isEn ? b.company_en : b.company_zh}
                </div>
              </div>
              <span className="text-sm text-slate-300 group-hover:text-[#46237F] group-hover:translate-x-0.5 transition shrink-0">›</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
