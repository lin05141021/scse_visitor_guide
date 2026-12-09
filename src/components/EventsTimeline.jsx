// ============================================================================
// EventsTimeline.jsx — 活動與論壇動態查詢頁籤（串接雲端 Google Sheets 議程表）
// 【React 教學重點 4：useMemo 效能過濾 ＋ 跨頁籤互動（點活動飛回平面圖定位）】
// ============================================================================

window.EventsTimeline = function EventsTimeline({
  events,
  lang,
  searchQuery,
  onLocateOnMap,
}) {
  const { useState, useMemo } = React;
  const isEn = lang === "en";

  // 日期與樓層篩選器
  const [selectedDate, setSelectedDate] = useState("ALL");
  const [selectedFloor, setSelectedFloor] = useState("ALL");

  const uniqueDates = useMemo(() => {
    const s = new Set();
    (events || []).forEach((ev) => ev.date && s.add(ev.date));
    return Array.from(s).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = (searchQuery || "").trim().toLowerCase();
    return (events || []).filter((ev) => {
      if (selectedDate !== "ALL" && ev.date !== selectedDate) return false;
      if (selectedFloor !== "ALL" && ev.floor !== selectedFloor) return false;
      if (q) {
        const hay = `${ev.title_zh} ${ev.title_en} ${ev.location} ${ev.domain} ${ev.desc_zh}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, selectedDate, selectedFloor, searchQuery]);

  const statusStyle = (st) => {
    if (st.includes("已額滿")) return "bg-slate-700 text-slate-300";
    if (st.includes("即將") || st.includes("候補")) return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
    if (st.includes("免報名")) return "bg-sky-500/20 text-sky-300 border border-sky-500/40";
    return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-950">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* 頂部篩選工具列 */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 p-3 rounded-xl border border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-slate-400 mr-1">
              📆 {isEn ? "Date:" : "展期日期："}
            </span>
            <button
              onClick={() => setSelectedDate("ALL")}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                selectedDate === "ALL" ? "bg-teal-500 text-slate-950" : "bg-slate-800 text-slate-300"
              }`}
            >
              {isEn ? "All Days" : "全部日期"}
            </button>
            {uniqueDates.map((d) => (
              <button
                key={d}
                onClick={() => setSelectedDate(d)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  selectedDate === d ? "bg-teal-500 text-slate-950" : "bg-slate-800 text-slate-300"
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
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  selectedFloor === fl ? "bg-sky-500 text-slate-950" : "bg-slate-800 text-slate-300"
                }`}
              >
                {fl === "ALL" ? (isEn ? "All Floors" : "全樓層") : fl}
              </button>
            ))}
          </div>
        </div>

        {/* 活動卡片列表 */}
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm bg-slate-900/50 rounded-2xl border border-slate-800">
            {isEn ? "No matching events found." : "查無符合條件的活動場次，請嘗試清除搜尋或切換日期。"}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredEvents.map((ev) => {
              const liveBadge = window.VisitorHelpers?.getLiveEventBadge(ev, lang);
              return (
              <article
                key={ev.id}
                className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-teal-500/60 transition flex flex-col justify-between gap-3 shadow"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {liveBadge && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${liveBadge.cls}`}>
                          {liveBadge.label}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[11px] font-mono font-bold">
                        {ev.date} {ev.start_time}-{ev.end_time}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-bold">
                        {ev.floor} • {ev.location}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusStyle(ev.status)}`}>
                      {ev.status}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white leading-snug">
                    {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{ev.desc_zh}</p>
                </div>

                {/* 底部操作鈕：在地圖上定位 ＋ 加入手機行事曆 ＋ 立即報名 */}
                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80">
                  <button
                    onClick={() => onLocateOnMap(ev.floor, ev.location)}
                    className="flex-1 px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-[11px] sm:text-xs font-bold transition whitespace-nowrap"
                  >
                    📍 {isEn ? "Map" : "看場地"}
                  </button>

                  <button
                    onClick={() => window.VisitorHelpers?.downloadEventIcs(ev, lang)}
                    className="flex-1 px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-200 text-[11px] sm:text-xs font-bold transition whitespace-nowrap"
                    title={isEn ? "Download .ics with 10-min reminder" : "下載 .ics 存入手機日曆（含前10分鐘提醒）"}
                  >
                    📆 {isEn ? "Calendar" : "加行事曆"}
                  </button>

                  {ev.register_url && !ev.status.includes("已額滿") && (
                    <a
                      href={ev.register_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 text-center px-2 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-[11px] sm:text-xs font-extrabold transition whitespace-nowrap"
                    >
                      📝 {isEn ? "Register" : "立即報名"} ↗
                    </a>
                  )}
                </div>
              </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
