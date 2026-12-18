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
    if (st.includes("已額滿")) return "bg-slate-100 text-slate-500";
    if (st.includes("即將") || st.includes("候補")) return "bg-amber-50 text-amber-800";
    if (st.includes("免報名")) return "bg-[#E6F6FD] text-[#0277BD]";
    return "bg-[#E6F7F3] text-[#00897B]";
  };

  return (
    <div className="space-y-4">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-extrabold text-[#2A1B4D]">
          {isEn ? "Forums & Live Events" : "論壇與展場活動時間表"}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isEn
            ? "Tap 'Map' on any session to highlight its stage or booth immediately."
            : "點擊任一場次的「看場地」，旁邊平面圖會立刻切換樓層並標示場地。"}
        </p>
      </div>

      {/* 簡潔搜尋框 */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isEn ? "Search topic, stage, keynote..." : "搜尋論壇主題、舞台或關鍵字..."}
          className="w-full pl-8 pr-7 py-2 rounded-full bg-[#F4F7FB] border border-transparent focus:bg-white focus:border-[#00A0DF] focus:outline-none text-xs sm:text-sm text-slate-900 placeholder-slate-400 transition"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* 日期與樓層篩選（無外框淡底膠囊） */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedDate("ALL")}
            className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
              selectedDate === "ALL"
                ? "bg-[#46237F] text-white"
                : "bg-[#F4F7FB] text-slate-600 hover:bg-slate-200/70"
            }`}
          >
            {isEn ? "All Days" : "全部日期"}
          </button>
          {uniqueDates.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDate(d)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                selectedDate === d
                  ? "bg-[#46237F] text-white"
                  : "bg-[#F4F7FB] text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {d.slice(5)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {["ALL", "1F", "4F"].map((fl) => (
            <button
              key={fl}
              onClick={() => setSelectedFloor(fl)}
              className={`px-3 py-0.5 rounded-full text-[11px] font-bold transition ${
                selectedFloor === fl
                  ? "bg-[#00B08B] text-white"
                  : "bg-[#F4F7FB] text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {fl === "ALL" ? (isEn ? "All Floors" : "全樓層") : fl}
            </button>
          ))}
        </div>
      </div>

      {/* 無外框議程清單列 */}
      {filteredEvents.length === 0 ? (
        <div className="text-center py-8 text-xs text-slate-400">
          {isEn ? "No matching sessions." : "查無符合條件的活動場次。"}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredEvents.map((ev) => {
            const liveBadge = window.VisitorHelpers?.getLiveEventBadge(ev, lang);
            return (
              <article key={ev.id} className="py-3.5 space-y-2">
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {liveBadge && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${liveBadge.cls}`}>
                        {liveBadge.label}
                      </span>
                    )}
                    <span className="text-[11px] font-mono font-extrabold text-[#00A0DF]">
                      {ev.date.slice(5)} {ev.start_time}-{ev.end_time}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {ev.floor} {ev.location}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusStyle(ev.status)}`}>
                    {ev.status}
                  </span>
                </div>

                <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                  {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">{ev.desc_zh}</p>

                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => onLocateOnMap(ev.floor, ev.location)}
                    className="text-[11.5px] font-bold text-[#00A0DF] hover:text-[#0277BD] hover:underline whitespace-nowrap"
                  >
                    📍 {isEn ? "Map" : "看場地"}
                  </button>
                  <button
                    onClick={() => {
                      window.VisitorTracker?.track("event_ics", {
                        module: "events",
                        floor: ev.floor,
                        lang,
                        target_id: ev.id,
                        target_name: ev.title_zh || ev.title_en,
                        domain: ev.domain || "",
                      });
                      window.VisitorHelpers?.downloadEventIcs(ev, lang);
                    }}
                    className="text-[11.5px] font-bold text-slate-600 hover:text-[#46237F] hover:underline whitespace-nowrap"
                  >
                    📆 {isEn ? "Calendar" : "加行事曆"}
                  </button>
                  {ev.register_url && !ev.status.includes("已額滿") && (
                    <a
                      href={ev.register_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => window.VisitorTracker?.track("event_register", {
                        module: "events",
                        floor: ev.floor,
                        lang,
                        target_id: ev.id,
                        target_name: ev.title_zh || ev.title_en,
                        domain: ev.domain || "",
                      })}
                      className="ml-auto px-3 py-1 rounded-full bg-[#46237F] hover:bg-[#361964] text-white text-[11px] font-extrabold whitespace-nowrap transition"
                    >
                      {isEn ? "Register ↗" : "報名 ↗"}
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
