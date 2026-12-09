// ============================================================================
// BoothDrawer.jsx — 點擊攤位彈出的「動態資訊抽屜」（展示介紹＋活動＋媒合／導航串接）
// 【React 教學重點 3：條件渲染（Conditional Rendering）】
// 只要 `booth` 是 null，就回傳 null（畫面隱藏）；
// 只要點了地圖上任一攤位，`booth` 有值了，React 就會自動把這張資訊抽屜渲染出來！
// ============================================================================

window.BoothDrawer = function BoothDrawer({
  booth,
  lang,
  events,
  isFavorite,
  isVisited,
  noteText,
  onClose,
  onToggleFavorite,
  onToggleVisited,
  onChangeNote,
  onOpenAllEvents,
  onLocateEvent,
}) {
  if (!booth) return null;

  const isEn = lang === "en";
  const isFacility = booth.item_type === "facility";

  // 三層智慧比對：1) 本攤位/此場地專屬活動 → 2) 同主題領域論壇 → 3) 同樓層重點論壇（確保點任何攤位都看得到活動資訊！）
  const allEvents = events || [];
  const directEvents = allEvents.filter(
    (ev) =>
      ev.floor === booth.floor &&
      (ev.location === booth.booth_no || ev.location === booth.display_name)
  );
  const directIds = new Set(directEvents.map((e) => e.id));

  const sameDomainEvents = allEvents.filter(
    (ev) => !directIds.has(ev.id) && ev.domain === booth.domain
  );
  const sameDomainIds = new Set(sameDomainEvents.map((e) => e.id));

  const floorFallbackEvents = allEvents
    .filter((ev) => !directIds.has(ev.id) && !sameDomainIds.has(ev.id) && ev.floor === booth.floor)
    .slice(0, 2);

  const recommendedEvents =
    sameDomainEvents.length > 0 ? sameDomainEvents.slice(0, 3) : floorFallbackEvents;

  const statusColor = (st) => {
    if (st.includes("額滿") && !st.includes("即將")) return "bg-slate-700 text-slate-300";
    if (st.includes("即將") || st.includes("候補")) return "bg-amber-500/20 text-amber-300 border border-amber-500/40";
    if (st.includes("免報名")) return "bg-sky-500/20 text-sky-300 border border-sky-500/40";
    return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40";
  };

  return (
    <div className="fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 sm:w-[400px] z-50 flex flex-col max-h-[78vh] sm:max-h-full bg-slate-900 border-t sm:border-t-0 sm:border-l border-slate-700 shadow-2xl rounded-t-2xl sm:rounded-none overflow-hidden">
      {/* 抽屜頂部標題列 */}
      <div className="p-4 border-b border-slate-800 flex items-start justify-between gap-3 bg-slate-950/70">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
            <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-sky-500 text-slate-950">
              {booth.floor} • {booth.booth_no}
            </span>
            <span
              className="px-2 py-0.5 rounded-md text-[11px] font-bold"
              style={{
                backgroundColor: isFacility ? "#CBD5E1" : booth.color_bg || "#3B82F6",
                color: "#000000",
              }}
            >
              {isEn ? booth.domain_en || booth.domain : booth.domain}
            </span>
            {!isFacility && booth.booth_count && (
              <span className="text-[11px] text-slate-400 font-semibold">
                {booth.booth_count} {isEn ? "Booths" : "攤位"}
              </span>
            )}
          </div>
          <h2 className="text-lg font-extrabold text-white leading-snug">
            {isEn ? booth.display_name_en : booth.display_name}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {isEn ? booth.company_en : booth.company_zh}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onToggleVisited && onToggleVisited(booth.id)}
            className={`px-2 h-8 rounded-lg border flex items-center justify-center text-xs font-bold transition ${
              isVisited
                ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-emerald-300"
            }`}
            title={isEn ? "Mark as Visited" : "標記已逛過"}
          >
            {isVisited ? "✅" : "⬜"}
          </button>
          <button
            onClick={() => onToggleFavorite(booth.id)}
            className={`w-8 h-8 rounded-lg border flex items-center justify-center text-sm transition ${
              isFavorite
                ? "bg-amber-400/20 border-amber-400 text-amber-300"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:text-amber-300"
            }`}
            title={isEn ? "Bookmark" : "加入我的待逛清單"}
          >
            {isFavorite ? "⭐" : "☆"}
          </button>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold text-sm"
            title={isEn ? "Close" : "關閉"}
          >
            ✕
          </button>
        </div>
      </div>

      {/* 抽屜主內容（可捲動） */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* 1. 展示亮點介紹 */}
        <section>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-400 mb-1.5">
            ✨ {isEn ? "Showcase Highlights" : "展示亮點介紹"}
          </h3>
          <p className="text-sm text-slate-200 leading-relaxed bg-slate-800/60 p-3 rounded-xl border border-slate-800">
            {isEn ? booth.intro_en : booth.intro_zh}
          </p>
        </section>

        {/* 1.5 個人觀展隨手筆記（自動存在瀏覽器，離場可一鍵複製傳 LINE） */}
        {onChangeNote && (
          <section>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-1.5">
              📝 {isEn ? "My Quick Note (Private)" : "我的逛展小筆記（存在本機）"}
            </h3>
            <input
              type="text"
              value={noteText || ""}
              onChange={(e) => onChangeNote(booth.id, e.target.value)}
              placeholder={
                isEn
                  ? "e.g., Follow up with sales on pricing..."
                  : "例：已換名片、找王經理要簡報、產品很有興趣..."
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white placeholder-slate-500"
            />
          </section>
        )}

        {/* 2. 主推產品／展品 */}
        {(booth.product_zh || booth.product_en) && (
          <section>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400 mb-1.5">
              🧩 {isEn ? "Featured Solutions" : "重點展品與服務"}
            </h3>
            <div className="text-xs text-slate-200 bg-slate-800/50 p-3 rounded-xl border border-slate-800">
              {isEn ? booth.product_en : booth.product_zh}
            </div>
          </section>
        )}

        {/* 3. 外部服務動態串接按鈕列（商機媒合、3D/導覽地圖、影片、官網） */}
        <section className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            🔗 {isEn ? "Interactive Services" : "互動服務與外部串連"}
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {booth.matchmaking_url && (
              <a
                href={booth.matchmaking_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-slate-950 font-extrabold text-xs shadow transition"
              >
                <span>🤝 {isEn ? "Book B2B Matchmaking" : "預約此廠商商機媒合"}</span>
                <span>↗</span>
              </a>
            )}

            {booth.map_url && (
              <a
                href={booth.map_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-bold text-xs transition"
              >
                <span>🧭 {isEn ? "Open 3D / Indoor Navigation" : "開啟 3D／室內導覽定位"}</span>
                <span>↗</span>
              </a>
            )}

            <div className="flex gap-2">
              {booth.video_url && (
                <a
                  href={booth.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-bold text-xs transition"
                >
                  🎬 {isEn ? "Watch Video" : "展示影片"}
                </a>
              )}
              {booth.website && (
                <a
                  href={booth.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs transition"
                >
                  🌐 {isEn ? "Official Site" : "官方網站"}
                </a>
              )}
            </div>
          </div>
        </section>

        {/* 4. 此攤位專屬活動 ＋ 鄰近／同領域論壇資訊（點任一攤位都能直接掌握活動與報名） */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-400">
              📅{" "}
              {directEvents.length > 0
                ? isEn
                  ? `Sessions at ${booth.booth_no} (${directEvents.length})`
                  : `本點位專屬活動／論壇 (${directEvents.length})`
                : isEn
                ? "Recommended Forums & Events"
                : "相關領域＆同樓層推薦論壇"}
            </h3>
            {onOpenAllEvents && (
              <button
                onClick={onOpenAllEvents}
                className="text-[11px] font-bold text-teal-300 hover:text-teal-200 underline underline-offset-2"
              >
                {isEn ? "Full Schedule →" : "看全部時間表 →"}
              </button>
            )}
          </div>

          {directEvents.length > 0 && (
            <div className="space-y-2">
              {directEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/40 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-bold text-rose-200">
                      🔴 {ev.date} • {ev.start_time}-{ev.end_time}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor(ev.status)}`}>
                      {ev.status}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">
                    {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                  </div>
                  {ev.desc_zh && (
                    <p className="text-xs text-slate-300 leading-relaxed">{ev.desc_zh}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {ev.register_url && !ev.status.includes("已額滿") && (
                      <a
                        href={ev.register_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold transition"
                      >
                        📝 {isEn ? "Register Now" : "立即報名此場次"} ↗
                      </a>
                    )}
                    <button
                      onClick={() => window.VisitorHelpers?.downloadEventIcs(ev, lang)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-amber-200 text-xs font-bold transition"
                    >
                      📆 {isEn ? "Add to Calendar" : "加入行事曆"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {recommendedEvents.length > 0 && (
            <div className="space-y-2">
              {directEvents.length > 0 && (
                <div className="text-[11px] font-bold text-slate-400 pt-1">
                  {isEn ? "Other Related Forums Nearby" : "其他同領域／同樓層精選論壇"}
                </div>
              )}
              {recommendedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-xl bg-slate-800/70 border border-slate-700/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-bold text-sky-300">
                      {ev.date} • {ev.start_time}-{ev.end_time}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor(ev.status)}`}>
                      {ev.status}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">
                    {isEn ? ev.title_en || ev.title_zh : ev.title_zh}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    📍 {ev.floor} • {ev.location}（{ev.domain}）
                  </div>
                  {ev.desc_zh && (
                    <p className="text-xs text-slate-400 leading-relaxed">{ev.desc_zh}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    {onLocateEvent && (
                      <button
                        onClick={() => onLocateEvent(ev.floor, ev.location)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-sky-300 text-[11px] font-bold transition"
                      >
                        📍 {isEn ? "Go to Stage" : "跳至該場地"}
                      </button>
                    )}
                    <button
                      onClick={() => window.VisitorHelpers?.downloadEventIcs(ev, lang)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 text-amber-200 text-[11px] font-bold transition"
                    >
                      📆 {isEn ? "Calendar" : "加行事曆"}
                    </button>
                    {ev.register_url && !ev.status.includes("已額滿") && (
                      <a
                        href={ev.register_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/35 border border-teal-400/50 text-teal-200 text-[11px] font-bold transition"
                      >
                        📝 {isEn ? "Register" : "立即報名"} ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
