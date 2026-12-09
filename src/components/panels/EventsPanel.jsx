// ============================================================================
// EventsPanel.jsx — 模組 4：📅 論壇活動（沿用現有時間表、地圖定位、加行事曆 .ics 與報名）
// 直接呈現在側欄／手機底部抽屜中，看議程的同時直接連動平面圖定位場地！
// ============================================================================

window.EventsPanel = function EventsPanel({
  events,
  lang,
  onLocateOnMap,
}) {
  const { useState, useMemo } = React;
  const isEn = lang === "en";

  const [selectedDate, setSelectedDate] = useState("ALL");
  const [selectedFloor, setSelectedFloor] = useState("ALL");
  const [query, setQuery] = useState("");

  const uniqueDates = useMemo(() => {
    const s = new Set();
    (events || []).forEach((ev) => ev.date && s.add(ev.date));
    return Array.from(s).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (events || []).filter((ev) => {
      if (selectedDate !== "ALL" && ev.date !== selectedDate) return false;
      if (selectedFloor !== "ALL" && ev.floor !== selectedFloor) return false;
      if (q) {
        const hay = `${ev.title_zh} ${ev.title_en} ${ev.location} ${ev.domain} ${ev.desc_zh}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, selectedDate, selectedFloor, query]);

  const statusStyle = (st) => {
    if (st.includes("已額滿")) return "bg-slate-700 text-slate-300";
    if (st.includes("即將") || st.includes("候補")) return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
    if (st.includes("免報名")) return "bg-sky-500/20 text-sky-300 border border-sky-500/40";
    return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
  };

  return (
    <div className="space-y-3.5">
      <div>
        <h2 className="text-sm font-extrabold text-white">
          📅 {isEn ? "Forums & Live Events" : "論壇與展場活動時間表"}
        </h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {isEn
            ? "Tap 'Map' on any session to highlight its stage or booth immediately."
            : "點擊任一場次的「📍 看場地」，旁邊平面圖會立刻切換樓層並發光標示場地！"}
        </p>
      </div>

      {/* 搜尋框 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? "Search topic, stage, keynote..." : "搜尋論壇主題、舞台或關鍵字..."}
          className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-teal-400 focus:outline-none text-xs text-white placeholder-slate-500"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* 日期與樓層篩選 */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1 flex-wrap">
          <button
            onClick={() => setSelectedDate("ALL")}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
              selectedDate === "ALL" ? "bg-teal-500 text-slate-950" : "bg-slate-800 text-slate-300"
            }`}
          >
            {isEn ? "All Days" : "全部日期"}
          </button>
          {uniqueDates.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                selectedDate === d ? "bg-teal-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {d.slice(5)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          {["ALL", "1F", "4F"].map((fl) => (
            <button
              key={fl}
              onClick={() => setSelectedFloor(fl)}
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                selectedFloor === fl ? "bg-sky-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {fl === "ALL" ? (isEn ? "All Floors" : "全樓層") : fl}
            </button>
          ))}
        </div>
      </div>

      {/* 議程卡片清單 */}
      {filteredEvents.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-400 bg-slate-800/40 rounded-xl border border-slate-800">
          {isEn ? "No matching sessions." : "查無符合條件的活動場次。"}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredEvents.map((ev) => {
            const liveBadge = window.VisitorHelpers?.getLiveEventBadge(ev, lang);
            return (
              <article
                key={ev.id}
                className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/80 hover:border-teal-500/60 transition space-y-2"
              >
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1 flex-wrap">
                    {liveBadge && (
                      <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${liveBadge.cls}`}>
                        {liveBadge.label}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10.5px] font-mono font-bold">
                      {ev.date.slice(5)} {ev.start_time}-{ev.end_time}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-slate-300 text-[10.5px] font-bold">
                      {ev.floor} {ev.location}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusStyle(ev.status)}`}>
                    {ev.status}
                  </span>
                </div>

                <h3 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
                  {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                </h3>
                <p className="text-[11px] text-slate-400 leading-relaxed">{ev.desc_zh}</p>

                <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-700/60">
                  <button
                    onClick={() => onLocateOnMap(ev.floor, ev.location)}
                    className="flex-1 px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-sky-300 text-[11px] font-bold whitespace-nowrap"
                  >
                    📍 {isEn ? "Map" : "看場地"}
                  </button>
                  <button
                    onClick={() => window.VisitorHelpers?.downloadEventIcs(ev, lang)}
                    className="flex-1 px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-amber-200 text-[11px] font-bold whitespace-nowrap"
                  >
                    📆 {isEn ? "Calendar" : "加行事曆"}
                  </button>
                  {ev.register_url && !ev.status.includes("已額滿") && (
                    <a
                      href={ev.register_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center px-2 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-[11px] font-extrabold whitespace-nowrap"
                    >
                      📝 {isEn ? "Register" : "報名"} ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
