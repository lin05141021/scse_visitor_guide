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
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-400/40 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white">
            🤝 {isEn ? "AI B2B Matchmaking" : "AI 商機媒合服務"}
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold">
            {isEn ? "External Portal" : "串接外部系統"}
          </span>
        </div>
        <p className="text-xs text-slate-200 leading-relaxed">
          {isEn
            ? "Select any exhibitor on the floorplan to launch our external B2B Matchmaking platform with the booth pre-selected."
            : "本模組預留串接大會外部「AI 商機媒合系統」網頁。點擊地圖上任一參展商攤位，即可直接帶出該廠商專屬媒合預約入口。"}
        </p>
        <a
          href="https://smartcity.org.tw/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center w-full py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs shadow transition mt-1"
        >
          🌐 {isEn ? "Open External AI Matchmaking Portal ↗" : "前往外部 AI 商機媒合網頁 ↗"}
        </a>
      </div>

      {/* 若使用者點了地圖上的廠商，顯示專屬媒合卡片 */}
      {isSelectedExhibitor ? (
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-teal-400/50 space-y-2.5">
          <div className="text-[11px] font-bold text-teal-300">
            📍 {isEn ? "Selected Exhibitor" : "已選定洽談廠商"} • {selectedBooth.floor} {selectedBooth.booth_no}
          </div>
          <div>
            <div className="text-base font-extrabold text-white">
              {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
            </div>
            <div className="text-xs text-slate-400">
              {isEn ? selectedBooth.company_en : selectedBooth.company_zh}
            </div>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isEn ? selectedBooth.product_en : selectedBooth.product_zh}
          </p>
          <a
            href={selectedBooth.matchmaking_url || "https://smartcity.org.tw/"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-extrabold text-xs shadow transition"
          >
            <span>🤝 {isEn ? "Request Meeting with Exhibitor" : "預約與此廠商一對一媒合"}</span>
            <span>↗</span>
          </a>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-400">
            {isEn ? "Or tap an exhibitor on the map / list below:" : "點擊地圖攤位，或從下方快速選定洽談廠商："}
          </div>
          <div className="space-y-1.5">
            {exhibitors.slice(0, 8).map((b) => (
              <button
                key={b.id}
                onClick={() => onSelectBooth(b)}
                className="w-full text-left p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-800 hover:border-emerald-400/50 transition flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    <span className="text-emerald-300 mr-1.5">{b.booth_no}</span>
                    {isEn ? b.display_name_en : b.display_name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {isEn ? b.domain_en : b.domain}
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-300 shrink-0">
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
