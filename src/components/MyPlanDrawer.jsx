// ============================================================================
// MyPlanDrawer.jsx — 民眾免登入「我的待逛清單＋已逛打勾＋筆記＋一鍵複製傳 LINE」
// 【React 教學重點：陣列與物件 State 更新 ＋ 剪貼簿複製回饋（copied 狀態）】
// ============================================================================

window.MyPlanDrawer = function MyPlanDrawer({
  isOpen,
  lang,
  allBooths,
  favorites,
  visitedIds,
  notesByBooth,
  onClose,
  onJumpToBooth,
  onRemoveFavorite,
  onToggleVisited,
  onChangeNote,
}) {
  const { useState } = React;
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;
  const isEn = lang === "en";

  // 顯示所有「已收藏」或「已寫筆記／已逛過」的攤位，不怕漏掉
  const planBooths = allBooths.filter(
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
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex justify-end" onClick={onClose}>
      <div
        className="w-full max-w-md bg-slate-900 border-l border-slate-700 h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 頂部標題與完成進度 */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div>
            <h2 className="text-base font-extrabold text-amber-300">
              ⭐ {isEn ? "My Visit Plan & Notes" : "我的待逛清單與筆記"} ({planBooths.length})
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isEn
                ? `Visited ${visitedCount}/${planBooths.length} • Saved privately in browser`
                : `已逛進度：${visitedCount} / ${planBooths.length} 家（自動存於手機瀏覽器）`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
          >
            ✕
          </button>
        </div>

        {/* 清單項目（含打勾已逛、行內筆記輸入） */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {planBooths.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs leading-relaxed">
              {isEn
                ? "Click any booth on the map and tap ☆, or choose a Curated Trail to build your route!"
                : "點擊地圖上任一攤位按 ☆ 收藏，或點地圖上方的「🎯 推薦路線」一鍵匯入逛展清單！"}
            </div>
          ) : (
            planBooths.map((b) => {
              const isVisited = (visitedIds || []).includes(b.id);
              return (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border space-y-2 transition ${
                    isVisited
                      ? "bg-emerald-950/30 border-emerald-500/40"
                      : "bg-slate-800/80 border-slate-700"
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

                    <button
                      onClick={() => onJumpToBooth(b)}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-[11px] font-bold text-sky-300">
                        {b.floor} • {b.booth_no}
                      </div>
                      <div
                        className={`text-sm font-extrabold truncate ${
                          isVisited ? "line-through text-slate-400" : "text-white"
                        }`}
                      >
                        {isEn ? b.display_name_en : b.display_name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {isEn ? b.company_en : b.company_zh}
                      </div>
                    </button>

                    <button
                      onClick={() => onRemoveFavorite(b.id)}
                      className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 text-xs shrink-0"
                      title={isEn ? "Remove" : "移出清單"}
                    >
                      ✕
                    </button>
                  </div>

                  {/* 隨手備忘輸入框 */}
                  <input
                    type="text"
                    value={notesByBooth?.[b.id] || ""}
                    onChange={(e) => onChangeNote(b.id, e.target.value)}
                    placeholder={isEn ? "Add a quick note..." : "📝 記一句重點（例：索取報價／已換名片）..."}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-700/80 focus:border-amber-400 focus:outline-none text-xs text-slate-200 placeholder-slate-500"
                  />
                </div>
              );
            })
          )}
        </div>

        {/* 底部一鍵複製逛展紀錄傳 LINE */}
        {planBooths.length > 0 && (
          <div className="p-4 border-t border-slate-800 bg-slate-950/80">
            <button
              onClick={handleCopyForLine}
              className={`w-full py-2.5 rounded-xl font-extrabold text-xs shadow transition ${
                copied
                  ? "bg-emerald-500 text-slate-950"
                  : "bg-gradient-to-r from-amber-400 to-teal-400 hover:from-amber-300 hover:to-teal-300 text-slate-950"
              }`}
            >
              {copied
                ? isEn
                  ? "✅ Copied! Paste into LINE or Email"
                  : "✅ 已複製完成！直接到 LINE 貼上即可分享"
                : isEn
                ? "📋 Copy Visit Summary & Notes"
                : "📋 一鍵複製今日逛展清單與筆記（貼給自己或 LINE 群組）"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
