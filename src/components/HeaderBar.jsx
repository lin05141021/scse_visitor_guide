// ============================================================================
// HeaderBar.jsx — 頂部導覽列元件
// 【React 教學重點 1：Component（元件）與 Props（父層傳進來的參數）】
// 元件就像樂高積木：父層 App.jsx 把「目前樓層 floor、目前語系 lang、搜尋字 searchQuery」
// 以及「切換按鈕要呼叫的函式 onFloorChange / onToggleLang」透過 props 傳進來。
// ============================================================================

window.HeaderBar = function HeaderBar({
  meta,
  lang,
  floor,
  activeTab,
  searchQuery,
  favoriteCount,
  syncStatus,
  onFloorChange,
  onTabChange,
  onSearchChange,
  onToggleLang,
  onOpenFavorites,
  onOpenInfo,
}) {
  const isEn = lang === "en";
  const title = isEn ? (meta?.event_name_en || "2027 SCSE") : (meta?.event_name_zh || "2027 智慧城市展暨淨零城市展");
  const venue = isEn ? (meta?.venue_en || "TaiNEX 2") : (meta?.venue_zh || "南港展覽館二館");

  return (
    <header className="bg-slate-950/95 border-b border-slate-800 px-3 sm:px-5 py-2.5 z-30 shrink-0 backdrop-blur">
      <div className="max-w-7xl mx-auto flex flex-col gap-2">
        {/* 第一排：品牌名稱 ＋ 即時同步狀態 ＋ 語系／收藏按鈕 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400 to-sky-500 flex items-center justify-center text-slate-950 font-black text-sm shrink-0 shadow">
              27
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-white truncate">{title}</h1>
                {meta?.is_demo_layout && (
                  <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                    {isEn ? "Demo Map (Pre-Jan)" : "開發預覽版（待1月底換正式圖）"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="truncate">📍 {venue}</span>
                <span className="text-slate-600">•</span>
                <span className="inline-flex items-center gap-1 text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  {syncStatus || (isEn ? "Synced" : "資料同步中")}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* 觀展懶人包（交通／入場／Wi-Fi／設施） */}
            <button
              onClick={onOpenInfo}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-teal-300 transition"
              title={isEn ? "Visitor Guide & Transit" : "觀展須知（交通／Wi-Fi／設施）"}
            >
              <span>ℹ️</span>
              <span className="hidden md:inline">{isEn ? "Info" : "觀展須知"}</span>
            </button>

            {/* 我的待逛清單按鈕 */}
            <button
              onClick={onOpenFavorites}
              className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 transition"
              title={isEn ? "My Saved List" : "我的待逛清單"}
            >
              <span>⭐</span>
              <span className="hidden sm:inline">{isEn ? "My Plan" : "待逛清單"}</span>
              {favoriteCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                  {favoriteCount}
                </span>
              )}
            </button>

            {/* 繁中 / EN 一鍵切換 */}
            <button
              onClick={onToggleLang}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 transition"
            >
              {isEn ? "中文" : "EN"}
            </button>
          </div>
        </div>

        {/* 第二排：主頁籤切換（平面圖 / 活動論壇）＋ 樓層切換 ＋ 全站搜尋框 */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {/* 主功能頁籤 */}
            <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              <button
                onClick={() => onTabChange("map")}
                className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                  activeTab === "map"
                    ? "bg-teal-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                🗺️ {isEn ? "Interactive Map" : "互動平面圖"}
              </button>
              <button
                onClick={() => onTabChange("events")}
                className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                  activeTab === "events"
                    ? "bg-teal-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                📅 {isEn ? "Events & Forums" : "活動與論壇"}
              </button>
            </div>

            {/* 1F / 4F 切換（在平面圖頁籤顯示） */}
            {activeTab === "map" && (
              <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                {["1F", "4F"].map((fl) => (
                  <button
                    key={fl}
                    onClick={() => onFloorChange(fl)}
                    className={`px-2.5 py-1 rounded-md text-xs font-extrabold transition ${
                      floor === fl
                        ? "bg-sky-500 text-slate-950 shadow"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {fl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 搜尋框：手機版獨立滿寬不擠壓，桌機版並排於右側 */}
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-md">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                isEn
                  ? "Search exhibitor, booth no., AI, Net Zero, event..."
                  : "搜尋廠商、攤位號、產品關鍵字（如 AI、淨零）或活動..."
              }
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-900 border border-slate-700 focus:border-teal-400 focus:outline-none text-xs text-white placeholder-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
