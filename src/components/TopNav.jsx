// ============================================================================
// TopNav.jsx — 響應式頂部導覽列（左上改為官方 SCSE Logo ＋ 手機漢堡選單 ＋ 右上中英文）
// ============================================================================

window.TopNav = function TopNav({
  lang,
  floor,
  activeModule,
  onBackToCover,
  onSelectModule,
  onFloorChange,
  onToggleLang,
}) {
  const { useState } = React;
  const [menuOpen, setMenuOpen] = useState(false);
  const isEn = lang === "en";

  const navItems = [
    { id: "explore", icon: "🗺️", label: isEn ? "Free Explore" : "自由探索", desc: isEn ? "Guidebook & booth sessions" : "手冊介紹 × 攤位活動" },
    { id: "tour", icon: "🎯", label: isEn ? "Themed Tour" : "主題導覽", desc: isEn ? "Routes, favorites & notes" : "推薦路線 × 待逛清單 × 筆記" },
    { id: "match", icon: "🤝", label: isEn ? "AI Match" : "AI媒合", desc: isEn ? "External B2B matchmaking" : "串接外部商機媒合網頁" },
    { id: "events", icon: "📅", label: isEn ? "Events" : "論壇活動", desc: isEn ? "Schedule, map & calendar" : "議程時間表 × 加行事曆" },
    { id: "info", icon: "ℹ️", label: isEn ? "Visitor Info" : "觀展須知", desc: isEn ? "Transit, Wi-Fi & facilities" : "交通 × Wi-Fi × 公設定位" },
  ];

  const currentItem = navItems.find((i) => i.id === activeModule) || navItems[0];

  return (
    <header className="bg-[#080E1E] border-b border-slate-800 px-3 sm:px-4 py-2 z-50 shrink-0 relative">
      <div className="flex items-center justify-between gap-2">
        {/* 手機版左側：官方 SCSE Logo（回封面）＋ 漢堡選單鈕 */}
        <div className="flex md:hidden items-center gap-1.5 min-w-0">
          <button
            onClick={onBackToCover}
            className="bg-white px-2 py-1 rounded-lg shadow shrink-0 flex items-center"
            title={isEn ? "Back to Cover" : "回到封面頁"}
          >
            <img src="./assets/scse_logo.png" alt="SCSE" className="h-5 w-auto object-contain" />
          </button>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-extrabold text-xs shrink-0"
            aria-label="開啟功能選單"
          >
            <span className="text-sm leading-none">{menuOpen ? "✕" : "☰"}</span>
            <span>{currentItem.label}</span>
          </button>
        </div>

        {/* 電腦版左側：官方 SCSE Logo（點擊回封面） */}
        <button
          onClick={onBackToCover}
          className="hidden md:flex items-center gap-2 bg-white hover:bg-sky-50 px-2.5 py-1 rounded-lg shadow transition shrink-0"
          title={isEn ? "Back to Home Cover" : "點擊回到主封面海報"}
        >
          <img src="./assets/scse_logo.png" alt="SCSE smartcity.org.tw" className="h-6 w-auto object-contain" />
        </button>

        {/* 電腦版中間：五大功能模組橫向切換列 */}
        <nav className="hidden md:flex items-center gap-1 py-0.5">
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectModule(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition flex items-center gap-1 ${
                  active
                    ? "bg-teal-500 text-slate-950 shadow"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 右側（共用）：1F/4F 切換 ＋ 右上角中英文切換 */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-700">
            {["1F", "4F"].map((fl) => (
              <button
                key={fl}
                onClick={() => onFloorChange(fl)}
                className={`px-2 py-1 rounded-md text-[11px] font-extrabold transition ${
                  floor === fl
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {fl}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleLang}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-extrabold text-sky-300 transition"
          >
            {isEn ? "中文" : "EN"}
          </button>
        </div>
      </div>

      {/* 手機版漢堡展開選單（全不透明深色卡片） */}
      {menuOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 top-[49px] bg-black/60 z-40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="md:hidden fixed inset-x-0 top-[49px] bg-[#0F172A] border-b-2 border-teal-500/60 shadow-2xl z-50 p-3 space-y-1.5">
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectModule(item.id);
                    setMenuOpen(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between transition ${
                    active
                      ? "bg-teal-500 text-slate-950 border-teal-300 font-black"
                      : "bg-[#1E293B] text-white border-slate-700 hover:border-teal-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg">{item.icon}</span>
                    <div>
                      <div className="text-sm font-extrabold leading-tight">{item.label}</div>
                      <div className={`text-[11px] mt-0.5 ${active ? "text-slate-900/80 font-bold" : "text-slate-400"}`}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold">{active ? "✓" : "›"}</span>
                </button>
              );
            })}

            <button
              onClick={() => {
                setMenuOpen(false);
                onBackToCover();
              }}
              className="w-full mt-1 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-white"
            >
              🏠 {isEn ? "Back to Cover Poster" : "回到主視覺海報封面"}
            </button>
          </div>
        </>
      )}
    </header>
  );
};
