// ============================================================================
// TourPanel.jsx — 模組 2：🎯 主題導覽（推薦路線 ＋ 攤位收藏 ＋ 待逛清單 ＋ 逛展筆記）
// 把「路線規劃、收藏、已逛打勾、筆記與複製傳 LINE」全部集中在此模組，與自由探索徹底分流！
// ============================================================================

window.TourPanel = function TourPanel({
  lang,
  allBooths,
  tourRoutes,
  activeRoute,
  selectedBooth,
  favorites,
  visitedIds,
  notesByBooth,
  onSelectRoute,
  onSaveRouteToFavorites,
  onSelectBooth,
  onToggleFavorite,
  onToggleVisited,
  onChangeNote,
}) {
  const { useState } = React;
  const [subTab, setSubTab] = useState("routes"); // "routes" | "plan"
  const [copied, setCopied] = useState(false);
  const isEn = lang === "en";

  const planBooths = (allBooths || []).filter(
    (b) =>
      favorites.includes(b.id) ||
      (visitedIds || []).includes(b.id) ||
      Boolean((notesByBooth?.[b.id] || "").trim())
  );
  const visitedCount = planBooths.filter((b) => (visitedIds || []).includes(b.id)).length;

  const handleCopyForLine = async () => {
    const text = window.VisitorHelpers?.formatVisitSummaryForLine(
      planBooths,
      visitedIds || [],
      notesByBooth || {},
      lang
    );
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="space-y-4">
      {/* 頂部子頁籤切換：推薦路線 vs 我的待逛清單與筆記 */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => setSubTab("routes")}
          className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
            subTab === "routes"
              ? "bg-amber-400 text-slate-950 shadow"
              : "text-slate-300 hover:text-white"
          }`}
        >
          🎯 {isEn ? "Curated Routes" : "推薦逛展路線"}
        </button>
        <button
          onClick={() => setSubTab("plan")}
          className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
            subTab === "plan"
              ? "bg-amber-400 text-slate-950 shadow"
              : "text-slate-300 hover:text-white"
          }`}
        >
          ⭐ {isEn ? `My Plan (${planBooths.length})` : `待逛清單 (${planBooths.length})`}
        </button>
      </div>

      {/* 若正在地圖上點選了某攤位：立刻提供「收藏 ⭐／已逛 ✅／寫筆記 📝」快速操作卡 */}
      {selectedBooth && (
        <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold text-amber-300">
                {isEn ? "Selected on Map" : "目前點選攤位"} • {selectedBooth.floor} {selectedBooth.booth_no}
              </div>
              <div className="text-sm font-extrabold text-white truncate">
                {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onToggleFavorite(selectedBooth.id)}
                className={`px-2 py-1 rounded-lg text-xs font-bold border transition ${
                  favorites.includes(selectedBooth.id)
                    ? "bg-amber-400 text-slate-950 border-amber-300"
                    : "bg-slate-800 text-amber-200 border-slate-700"
                }`}
              >
                {favorites.includes(selectedBooth.id) ? "⭐ 已收藏" : "☆ 收藏"}
              </button>
              <button
                onClick={() => onToggleVisited(selectedBooth.id)}
                className={`px-2 py-1 rounded-lg text-xs font-bold border transition ${
                  visitedIds.includes(selectedBooth.id)
                    ? "bg-emerald-500 text-slate-950 border-emerald-400"
                    : "bg-slate-800 text-slate-300 border-slate-700"
                }`}
              >
                {visitedIds.includes(selectedBooth.id) ? "✅ 已逛" : "⬜ 未逛"}
              </button>
            </div>
          </div>
          <input
            type="text"
            value={notesByBooth?.[selectedBooth.id] || ""}
            onChange={(e) => onChangeNote(selectedBooth.id, e.target.value)}
            placeholder={isEn ? "Write a quick visit note..." : "📝 隨手記一句筆記（自動存入待逛清單）..."}
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white placeholder-slate-500"
          />
        </div>
      )}

      {/* 子頁籤 1：主題推薦路線 */}
      {subTab === "routes" ? (
        <div className="space-y-3">
          <p className="text-[11px] text-slate-400">
            {isEn
              ? "Pick a curated trail to highlight numbered stops (1→4) directly on the floorplan."
              : "選擇任一條主題路線，地圖會立刻標出 ①→②→③→④ 逛展順序，也能一次全收進待逛清單！"}
          </p>

          {(tourRoutes || []).map((rt) => {
            const isAct = activeRoute?.id === rt.id;
            return (
              <div
                key={rt.id}
                className={`p-3.5 rounded-2xl border transition space-y-2.5 ${
                  isAct
                    ? "bg-amber-500/15 border-amber-400 shadow-lg"
                    : "bg-slate-800/60 border-slate-800 hover:border-slate-600"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span>{rt.icon}</span>
                      <span>{isEn ? rt.name_en : rt.name_zh}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {isEn ? rt.desc_en : rt.desc_zh}
                    </p>
                  </div>
                  <button
                    onClick={() => onSelectRoute(isAct ? null : rt)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 transition ${
                      isAct
                        ? "bg-slate-900 text-amber-300 border border-amber-400/50"
                        : "bg-amber-400 text-slate-950 hover:bg-amber-300"
                    }`}
                  >
                    {isAct ? (isEn ? "Active ✓" : "顯示中 ✓") : (isEn ? "Show" : "套用路線")}
                  </button>
                </div>

                {/* 站點清單 */}
                <div className="flex flex-wrap gap-1.5">
                  {rt.stops.map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        onSelectRoute(rt);
                        onSelectBooth(s);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-950/70 hover:bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 flex items-center gap-1"
                    >
                      <span className="w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black inline-flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span>{s.floor} {isEn ? s.display_name_en : s.display_name}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => {
                    onSaveRouteToFavorites(rt.stops);
                    setSubTab("plan");
                  }}
                  className="w-full py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-xs font-bold transition"
                >
                  ⭐ {isEn ? `Add All ${rt.stops.length} Stops to My Plan` : `整條路線 (${rt.stops.length} 站) 一次加入待逛清單`}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* 子頁籤 2：我的待逛清單 ＋ 逛展筆記 ＋ 複製傳 LINE */
        <div className="space-y-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {isEn
                ? `Progress: ${visitedCount} / ${planBooths.length} visited`
                : `已完成逛展：${visitedCount} / ${planBooths.length} 家（自動存於手機）`}
            </span>
          </div>

          {planBooths.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-2xl bg-slate-800/40 border border-slate-800 text-xs text-slate-400 leading-relaxed">
              {isEn
                ? "No saved booths yet. Tap any booth on the map to bookmark, or add a Curated Route!"
                : "目前清單是空的！點一下地圖上想逛的攤位按「☆ 收藏」，或從「推薦逛展路線」一鍵匯入。"}
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {planBooths.map((b) => {
                  const isVisited = (visitedIds || []).includes(b.id);
                  return (
                    <div
                      key={b.id}
                      className={`p-3 rounded-xl border space-y-2 transition ${
                        isVisited
                          ? "bg-emerald-950/30 border-emerald-500/40"
                          : "bg-slate-800/75 border-slate-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => onToggleVisited(b.id)}
                          className="mt-0.5 text-base leading-none shrink-0"
                          title={isEn ? "Toggle Visited" : "標記已逛過"}
                        >
                          {isVisited ? "✅" : "⬜"}
                        </button>
                        <button onClick={() => onSelectBooth(b)} className="text-left min-w-0 flex-1">
                          <div className="text-[10.5px] font-bold text-sky-300">
                            {b.floor} • {b.booth_no}
                          </div>
                          <div
                            className={`text-xs sm:text-sm font-extrabold truncate ${
                              isVisited ? "line-through text-slate-400" : "text-white"
                            }`}
                          >
                            {isEn ? b.display_name_en : b.display_name}
                          </div>
                        </button>
                        <button
                          onClick={() => onToggleFavorite(b.id)}
                          className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs shrink-0"
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        type="text"
                        value={notesByBooth?.[b.id] || ""}
                        onChange={(e) => onChangeNote(b.id, e.target.value)}
                        placeholder={isEn ? "Add note..." : "📝 記一句重點（例：已換名片／索取報價）..."}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-slate-700/80 focus:border-amber-400 focus:outline-none text-xs text-slate-200 placeholder-slate-500"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleCopyForLine}
                className={`w-full py-2.5 rounded-xl font-extrabold text-xs shadow transition ${
                  copied
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-gradient-to-r from-amber-400 to-teal-400 hover:from-amber-300 hover:to-teal-300 text-slate-950"
                }`}
              >
                {copied
                  ? isEn ? "✅ Copied! Paste to LINE" : "✅ 已複製完成！可直接貼到 LINE 分享"
                  : isEn ? "📋 Copy Visit Plan & Notes" : "📋 一鍵複製待逛清單與筆記（傳 LINE）"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
