// ============================================================================
// MatchmakingPanel.jsx — 模組 3：🤝 AI 媒合（保留獨立模組，預留串接外部商機媒合網頁）
// ============================================================================

window.MatchmakingPanel = function MatchmakingPanel({
  lang,
  selectedBooth,
  booths,
  onSelectBooth,
}) {
  const isEn = lang === "en";
  const exhibitors = (booths || []).filter((b) => b.item_type === "exhibitor");
  const isSelectedExhibitor = selectedBooth && selectedBooth.item_type === "exhibitor";

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#2A1B4D]">
            {isEn ? "AI B2B Matchmaking" : "AI 商機媒合服務"}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F3] text-[#00897B] text-[10.5px] font-bold">
            {isEn ? "External Portal" : "串接外部系統"}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          {isEn
            ? "Select any exhibitor on the floorplan to launch our external B2B Matchmaking platform with the booth pre-selected."
            : "本模組預留串接大會外部「AI 商機媒合系統」網頁。點擊地圖上任一參展商攤位，即可直接帶出該廠商專屬媒合預約入口。"}
        </p>
        <a
          href="https://smartcity.org.tw/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center w-full py-2.5 rounded-full bg-[#00B08B] hover:bg-[#008F71] text-white font-extrabold text-xs shadow-xs transition mt-1"
        >
          🌐 {isEn ? "Open External AI Matchmaking Portal ↗" : "前往外部 AI 商機媒合網頁 ↗"}
        </a>
      </div>

      {/* 若使用者點了地圖上的廠商，無外框簡潔呈現專屬媒合區 */}
      {isSelectedExhibitor ? (
        <div className="pl-3.5 border-l-[3px] border-[#00B08B] space-y-2.5">
          <div className="text-[11px] font-bold text-[#00897B]">
            📍 {isEn ? "Selected Exhibitor" : "已選定洽談廠商"} • {selectedBooth.floor} {selectedBooth.booth_no}
          </div>
          <div>
            <div className="text-base font-extrabold text-[#2A1B4D]">
              {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
            </div>
            <div className="text-xs text-slate-500">
              {isEn ? selectedBooth.company_en : selectedBooth.company_zh}
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            {isEn ? selectedBooth.product_en : selectedBooth.product_zh}
          </p>
          <a
            href={selectedBooth.matchmaking_url || "https://smartcity.org.tw/"}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => window.VisitorTracker?.track("matchmaking_click", {
              module: "match",
              floor: selectedBooth.floor,
              lang,
              target_id: selectedBooth.booth_no,
              target_name: selectedBooth.display_name,
              domain: selectedBooth.domain || "",
            })}
            className="flex items-center justify-between px-4 py-2.5 rounded-full bg-[#46237F] hover:bg-[#361964] text-white font-extrabold text-xs shadow-xs transition"
          >
            <span>🤝 {isEn ? "Request Meeting with Exhibitor" : "預約與此廠商一對一媒合"}</span>
            <span>↗</span>
          </a>
        </div>
      ) : (
        <div>
          <div className="text-xs font-bold text-slate-400 pb-1.5 border-b border-slate-100">
            {isEn ? "Or tap an exhibitor on the map / list below:" : "點擊地圖攤位，或從下方快速選定洽談廠商："}
          </div>
          <div className="divide-y divide-slate-100">
            {exhibitors.slice(0, 8).map((b) => (
              <button
                key={b.id}
                onClick={() => onSelectBooth(b)}
                className="w-full text-left py-3 px-2 -mx-2 rounded-lg hover:bg-[#F2FBF8] transition flex items-center justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#00897B] truncate transition">
                    <span className="text-[#00A0DF] font-mono font-extrabold mr-2">{b.booth_no}</span>
                    {isEn ? b.display_name_en : b.display_name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {isEn ? b.domain_en : b.domain}
                  </div>
                </div>
                <span className="text-[11.5px] font-bold text-[#00897B] shrink-0">
                  {isEn ? "Select →" : "媒合 ›"}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
