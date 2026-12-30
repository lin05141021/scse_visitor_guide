// ============================================================================
// TopNav.jsx — 響應式頂部導覽列（左上改為官方 SCSE Logo ＋ 手機漢堡選單 ＋ 右上中英文）
// ============================================================================

window.TopNav = function TopNav({
  lang,
  floor,
  activeModule,
  preEnter,
  onBackToCover,
  onSelectModule,
  onFloorChange,
  onToggleLang,
}) {
  const { useState, useRef, useEffect } = React;
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, ready: false });
  const navRef = useRef(null);
  const tabRefs = useRef({});
  const menuTimerRef = useRef(null);
  const isEn = lang === "en";

  const closeMenuSmooth = (afterClose) => {
    if (!menuOpen) {
      if (afterClose) afterClose();
      return;
    }
    if (menuTimerRef.current) clearTimeout(menuTimerRef.current);
    setMenuClosing(true);
    menuTimerRef.current = setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
      if (afterClose) afterClose();
    }, 190);
  };

  const toggleMenuSmooth = () => {
    if (menuOpen) {
      closeMenuSmooth();
    } else {
      if (menuTimerRef.current) clearTimeout(menuTimerRef.current);
      setMenuClosing(false);
      setMenuOpen(true);
    }
  };

  useEffect(() => () => {
    if (menuTimerRef.current) clearTimeout(menuTimerRef.current);
  }, []);

  const navItems = [
    { id: "explore", icon: "🗺️", label: isEn ? "Free Explore" : "自由探索", desc: isEn ? "Guidebook & booth sessions" : "手冊介紹 × 攤位活動" },
    { id: "tour", icon: "🎯", label: isEn ? "Themed Tour" : "主題導覽", desc: isEn ? "Routes, favorites & notes" : "推薦路線 × 待逛清單 × 筆記" },
    { id: "match", icon: "🤝", label: isEn ? "AI Match" : "AI媒合", desc: isEn ? "External B2B matchmaking" : "串接外部商機媒合網頁" },
    { id: "events", icon: "📅", label: isEn ? "Events" : "論壇活動", desc: isEn ? "Schedule, map & calendar" : "議程時間表 × 加行事曆" },
    { id: "info", icon: "ℹ️", label: isEn ? "Visitor Info" : "觀展須知", desc: isEn ? "Transit, Wi-Fi & facilities" : "交通 × Wi-Fi × 公設定位" },
  ];

  // 計算電腦版頁籤底部 SCSE 漸層滑動光條的精準位置與寬度
  useEffect(() => {
    const updateIndicator = () => {
      const btn = tabRefs.current[activeModule];
      const navEl = navRef.current;
      if (!btn || !navEl) return;
      const bRect = btn.getBoundingClientRect();
      const nRect = navEl.getBoundingClientRect();
      if (bRect.width > 0) {
        setIndicator({
          left: Math.round(bRect.left - nRect.left + 10),
          width: Math.max(20, Math.round(bRect.width - 20)),
          ready: true,
        });
      }
    };
    const raf = requestAnimationFrame(updateIndicator);
    window.addEventListener("resize", updateIndicator);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeModule, lang]);

  const currentItem = navItems.find((i) => i.id === activeModule) || navItems[0];

  return (
    <header className={`bg-white border-b border-slate-200 z-50 shrink-0 relative shadow-[0_1px_4px_rgba(15,23,42,0.05)] vg-topnav-wrap ${preEnter ? "is-pre-enter" : ""}`}>
      {/* 頂端 3px SCSE 品牌漸層線 */}
      <div className="h-[3px] w-full scse-top-brand-strip" aria-hidden="true"></div>
      <div className="px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
        {/* 手機版左側：官方 SCSE Logo（回封面）＋ 漢堡選單鈕 */}
        <div className="flex md:hidden items-center gap-1.5 min-w-0">
          <button
            onClick={onBackToCover}
            className="bg-white px-1.5 py-1 rounded-lg border border-slate-200 shrink-0 flex items-center hover:bg-slate-50 active:scale-95 transition"
            title={isEn ? "Back to Cover" : "回到封面頁"}
          >
            <img src="./assets/scse_logo.png" alt="SCSE" className="h-5 w-auto object-contain" />
          </button>
          <button
            onClick={toggleMenuSmooth}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F5F7FA] hover:bg-slate-200/70 border border-slate-200 text-slate-800 font-extrabold text-xs shrink-0 active:scale-95 transition"
            aria-label="開啟功能選單"
          >
            <span className="text-sm leading-none text-[#46237F]">{menuOpen && !menuClosing ? "✕" : "☰"}</span>
            <span>{currentItem.label}</span>
          </button>
        </div>

        {/* 電腦版左側：官方 SCSE Logo（點擊回封面） */}
        <button
          onClick={onBackToCover}
          className="hidden md:flex items-center gap-2 bg-white hover:bg-slate-50 px-2 py-1 rounded-lg transition active:scale-95 shrink-0"
          title={isEn ? "Back to Home Cover" : "點擊回到主封面海報"}
        >
          <img src="./assets/scse_logo.png" alt="SCSE smartcity.org.tw" className="h-6 w-auto object-contain" />
        </button>

        {/* 電腦版中間：五大功能模組橫向切換列（滑動漸層光條指示目前頁籤） */}
        <nav ref={navRef} className="hidden md:flex items-center gap-1 py-0.5 relative">
          {navItems.map((item) => {
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => { tabRefs.current[item.id] = el; }}
                onClick={() => onSelectModule(item.id)}
                className={`relative px-3.5 py-2 text-xs font-bold shrink-0 transition-colors duration-200 flex items-center gap-1.5 rounded-lg ${
                  active
                    ? "text-[#46237F] bg-[#F3EEF9]/70"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#46237F]"
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
          {indicator.ready && (
            <span
              className="vg-nav-indicator scse-top-brand-strip"
              style={{
                width: `${indicator.width}px`,
                transform: `translateX(${indicator.left}px)`,
              }}
              aria-hidden="true"
            />
          )}
        </nav>

        {/* 右側（共用）：1F/4F 滑動膠囊切換（主視覺青綠）＋ 右上角中英文切換 */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="vg-floor-pill">
            <span className={`vg-floor-pill__thumb ${floor === "4F" ? "is-4f" : ""}`} aria-hidden="true" />
            {["1F", "4F"].map((fl) => (
              <button
                key={fl}
                onClick={() => onFloorChange(fl)}
                className={`relative z-10 px-3 py-1 rounded-full text-[11px] font-extrabold transition-colors duration-200 ${
                  floor === fl
                    ? "text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {fl}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleLang}
            className="px-3 py-1.5 rounded-full bg-[#F3EEF9] hover:bg-[#46237F] text-[#46237F] hover:text-white text-[11px] font-extrabold transition active:scale-95"
          >
            {isEn ? "中文" : "EN"}
          </button>
        </div>
      </div>

      {/* 手機版漢堡展開選單（淺色潔白卡片＋進出柔和滑動動畫） */}
      {menuOpen && (
        <>
          <div
            className={`md:hidden fixed inset-0 top-[52px] bg-slate-900/35 z-40 vg-mobile-backdrop ${menuClosing ? "is-closing" : ""}`}
            onClick={() => closeMenuSmooth()}
          />
          <div className={`md:hidden fixed inset-x-0 top-[52px] bg-white border-b-2 border-[#46237F]/30 shadow-xl z-50 p-3 space-y-1.5 vg-mobile-menu ${menuClosing ? "is-closing" : ""}`}>
            {navItems.map((item) => {
              const active = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => closeMenuSmooth(() => onSelectModule(item.id))}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border flex items-center justify-between transition active:scale-[0.99] ${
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
              onClick={() => closeMenuSmooth(() => onBackToCover())}
              className="w-full mt-1 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 hover:text-slate-900 active:scale-[0.99] transition"
            >
              🏠 {isEn ? "Back to Cover Poster" : "回到主視覺海報封面"}
            </button>
          </div>
        </>
      )}
    </header>
  );
};
