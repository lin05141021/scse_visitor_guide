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
    window.VisitorTracker?.track("plan_copy_line", {
      module: "tour",
      lang,
      target_id: "plan_" + planBooths.length,
      target_name: "LINE清單複製",
      extra: "count=" + planBooths.length,
    });
    setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="space-y-4">
      {/* 頂部無框底線式子頁籤：推薦路線 vs 待逛清單 */}
      <div className="flex items-center gap-5 border-b border-slate-100">
        <button
          onClick={() => setSubTab("routes")}
          className={`pb-2.5 text-xs sm:text-sm font-extrabold border-b-2 transition ${
            subTab === "routes"
              ? "border-[#46237F] text-[#46237F]"
              : "border-transparent text-slate-400 hover:text-slate-700"
          }`}
        >
          {isEn ? "Curated Routes" : "推薦逛展路線"}
        </button>
        <button
          onClick={() => setSubTab("plan")}
          className={`pb-2.5 text-xs sm:text-sm font-extrabold border-b-2 transition ${
            subTab === "plan"
              ? "border-[#00B08B] text-[#00897B]"
              : "border-transparent text-slate-400 hover:text-slate-700"
          }`}
        >
          {isEn ? `My Plan (${planBooths.length})` : `待逛清單 (${planBooths.length})`}
        </button>
      </div>

      {/* 目前點選攤位快速操作列（無外框、左側主視覺漸層強調條） */}
      {selectedBooth && (
        <div className="pl-3.5 py-2 border-l-[3px] border-[#00A0DF] bg-[#F5F9FC] rounded-r-lg pr-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#00A0DF]">
                {isEn ? "Selected on Map" : "目前點選攤位"} • {selectedBooth.floor} {selectedBooth.booth_no}
              </div>
              <div className="text-sm font-extrabold text-slate-900 truncate">
                {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => onToggleFavorite(selectedBooth.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                  favorites.includes(selectedBooth.id)
                    ? "bg-[#F2B418] text-slate-950"
                    : "bg-white text-slate-700 hover:bg-amber-50"
                }`}
              >
                {favorites.includes(selectedBooth.id) ? "⭐ 已收藏" : "☆ 收藏"}
              </button>
              <button
                onClick={() => onToggleVisited(selectedBooth.id)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition ${
                  visitedIds.includes(selectedBooth.id)
                    ? "bg-[#00B08B] text-white"
                    : "bg-white text-slate-700 hover:bg-emerald-50"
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
            className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-200 focus:border-[#00A0DF] focus:outline-none text-xs text-slate-900 placeholder-slate-400"
          />
        </div>
      )}

      {/* 子頁籤 1：主題推薦路線（無外框簡潔分隔列） */}
      {subTab === "routes" ? (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            {isEn
              ? "Pick a curated trail to highlight numbered stops (1→4) directly on the floorplan."
              : "選擇任一條主題路線，地圖會立刻標出 ①→②→③→④ 逛展順序，也能一次全收進待逛清單。"}
          </p>

          <div className="divide-y divide-slate-100">
            {(tourRoutes || []).map((rt) => {
              const isAct = activeRoute?.id === rt.id;
              return (
                <div
                  key={rt.id}
                  className={`py-4 space-y-2.5 transition ${
                    isAct ? "pl-3 border-l-[3px] border-[#46237F] bg-[#FAF8FD] -mx-2 px-3 rounded-r-lg" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-[#2A1B4D] flex items-center gap-1.5">
                        <span>{rt.icon}</span>
                        <span>{isEn ? rt.name_en : rt.name_zh}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isEn ? rt.desc_en : rt.desc_zh}
                      </p>
                    </div>
                    <button
                      onClick={() => onSelectRoute(isAct ? null : rt)}
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold shrink-0 transition ${
                        isAct
                          ? "bg-[#46237F] text-white"
                          : "bg-[#F3EEF9] text-[#46237F] hover:bg-[#46237F] hover:text-white"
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
                        className="px-2.5 py-1 rounded-full bg-[#F4F7FB] hover:bg-[#E6F4FA] text-[11.5px] font-bold text-slate-700 flex items-center gap-1.5 transition"
                      >
                        <span className="w-4 h-4 rounded-full bg-[#00A0DF] text-white text-[10px] font-black inline-flex items-center justify-center">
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
                    className="text-xs font-bold text-[#00897B] hover:text-[#00695C] hover:underline pt-0.5"
                  >
                    + {isEn ? `Add all ${rt.stops.length} stops to My Plan` : `整條路線 (${rt.stops.length} 站) 一次加入待逛清單`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* 子頁籤 2：我的待逛清單 ＋ 逛展筆記 ＋ 複製傳 LINE（無外框） */
        <div className="space-y-3">
          <div className="text-xs text-slate-500">
            {isEn
              ? `Progress: ${visitedCount} / ${planBooths.length} visited`
              : `已完成逛展：${visitedCount} / ${planBooths.length} 家（自動存於手機）`}
          </div>

          {planBooths.length === 0 ? (
            <div className="text-center py-8 px-4 text-xs text-slate-400 leading-relaxed">
              {isEn
                ? "No saved booths yet. Tap any booth on the map to bookmark, or add a Curated Route!"
                : "目前清單是空的。點一下地圖上想逛的攤位按「☆ 收藏」，或從「推薦逛展路線」一鍵匯入。"}
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {planBooths.map((b) => {
                  const isVisited = (visitedIds || []).includes(b.id);
                  return (
                    <div key={b.id} className="py-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => onToggleVisited(b.id)}
                          className="mt-0.5 text-base leading-none shrink-0"
                          title={isEn ? "Toggle Visited" : "標記已逛過"}
                        >
                          {isVisited ? "✅" : "⬜"}
                        </button>
                        <button onClick={() => onSelectBooth(b)} className="text-left min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-[#00A0DF]">
                            {b.floor} • {b.booth_no}
                          </div>
                          <div
                            className={`text-xs sm:text-sm font-extrabold truncate ${
                              isVisited ? "line-through text-slate-400" : "text-slate-900"
                            }`}
                          >
                            {isEn ? b.display_name_en : b.display_name}
                          </div>
                        </button>
                        <button
                          onClick={() => onToggleFavorite(b.id)}
                          className="px-2 py-0.5 text-slate-400 hover:text-[#C8267E] text-xs shrink-0"
                        >
                          ✕
                        </button>
                      </div>
                      <input
                        type="text"
                        value={notesByBooth?.[b.id] || ""}
                        onChange={(e) => onChangeNote(b.id, e.target.value)}
                        placeholder={isEn ? "Add note..." : "📝 記一句重點（例：已換名片／索取報價）..."}
                        className="w-full px-3 py-1.5 rounded-lg bg-[#F4F7FB] border border-transparent focus:bg-white focus:border-[#00A0DF] focus:outline-none text-xs text-slate-800 placeholder-slate-400"
                      />
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleCopyForLine}
                className={`w-full py-2.5 rounded-full font-extrabold text-xs shadow-sm transition ${
                  copied
                    ? "bg-[#00B08B] text-white"
                    : "bg-[#46237F] hover:bg-[#361964] text-white"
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
