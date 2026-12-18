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
    <header className="bg-white border-b border-slate-200 z-50 shrink-0 relative shadow-[0_1px_4px_rgba(15,23,42,0.05)]">
      {/* 頂端 3px SCSE 品牌漸層線 */}
      <div className="h-[3px] w-full scse-top-brand-strip" aria-hidden="true"></div>
      <div className="px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
        {/* 手機版左側：官方 SCSE Logo（回封面）＋ 漢堡選單鈕 */}
        <div className="flex md:hidden items-center gap-1.5 min-w-0">
          <button
            onClick={onBackToCover}
            className="bg-white px-1.5 py-1 rounded-lg border border-slate-200 shrink-0 flex items-center hover:bg-slate-50"
            title={isEn ? "Back to Cover" : "回到封面頁"}
          >
            <img src="./assets/scse_logo.png" alt="SCSE" className="h-5 w-auto object-contain" />
          </button>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] hover:bg-slate-200/70 border border-slate-200 text-slate-800 font-extrabold text-xs shrink-0"
            aria-label="開啟功能選單"
          >
            <span className="text-sm leading-none text-[#46237F]">{menuOpen ? "✕" : "☰"}</span>
            <span>{currentItem.label}</span>
          </button>
        </div>

        {/* 電腦版左側：官方 SCSE Logo（點擊回封面） */}
        <button
          onClick={onBackToCover}
          className="hidden md:flex items-center gap-2 bg-white hover:bg-slate-50 px-2 py-1 rounded-lg transition shrink-0"
          title={isEn ? "Back to Home Cover" : "點擊回到主封面海報"}
        >
          <img src="./assets/scse_logo.png" alt="SCSE smartcity.org.tw" className="h-6 w-auto object-contain" />
        </button>

        {/* 電腦版中間：五大功能模組橫向切換列（無重框、主視覺深紫強調＋漸層底線） */}
        <nav className="hidden md:flex items-center gap-1 py-0.5">
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectModule(item.id)}
                className={`relative px-3.5 py-2 text-xs font-bold shrink-0 transition flex items-center gap-1.5 rounded-lg ${
                  active
                    ? "text-[#46237F] bg-[#F3EEF9]/70"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#46237F]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span
                    className="absolute left-3 right-3 bottom-0.5 h-[2px] rounded-full scse-top-brand-strip"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* 右側（共用）：1F/4F 切換（主視覺青綠）＋ 右上角中英文切換 */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex bg-[#F1F5FA] p-0.5 rounded-full">
            {["1F", "4F"].map((fl) => (
              <button
                key={fl}
                onClick={() => onFloorChange(fl)}
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold transition ${
                  floor === fl
                    ? "bg-[#00B08B] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {fl}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleLang}
            className="px-3 py-1.5 rounded-full bg-[#F3EEF9] hover:bg-[#46237F] text-[#46237F] hover:text-white text-[11px] font-extrabold transition"
          >
            {isEn ? "中文" : "EN"}
          </button>
        </div>
      </div>

      {/* 手機版漢堡展開選單（淺色潔白卡片） */}
      {menuOpen && (
        <>
          <div
            className="md:hidden fixed inset-0 top-[52px] bg-slate-900/35 z-40"
            onClick={() => setMenuOpen(false)}
          />
          <div className="md:hidden fixed inset-x-0 top-[52px] bg-white border-b-2 border-[#46237F]/30 shadow-xl z-50 p-3 space-y-1.5">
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
                      ? "bg-[#46237F] text-white border-[#46237F] font-extrabold shadow-sm"
                      : "bg-[#F8FAFC] text-slate-800 border-slate-200 hover:border-[#46237F]/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-base">{item.icon}</span>
                    <div>
                      <div className="text-sm font-extrabold leading-tight">{item.label}</div>
                      <div className={`text-[11px] mt-0.5 ${active ? "text-purple-100" : "text-slate-500"}`}>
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
              className="w-full mt-1 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 hover:text-slate-900"
            >
              🏠 {isEn ? "Back to Cover Poster" : "回到主視覺海報封面"}
            </button>
          </div>
        </>
      )}
    </header>
  );
};
