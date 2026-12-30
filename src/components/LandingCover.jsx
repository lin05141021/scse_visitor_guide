// ============================================================================
// LandingCover.jsx — 2027 智慧城市展｜立體翻頁手冊封面 ＋ 右側五色直書書籤
//   • 一本可翻開的立體手冊，五個功能為從書頁右緣伸出的索引書籤標籤
//   • 翻開後右半頁以漸出效果呈現對齊書頁尺寸的平面圖預覽
//   • 點選書籤採兩段式無縫轉場：先翻開浮現右頁內容 → 再由右頁座標順滑放大成全螢幕進入主畫面
//   • 手機版自動隱藏書籤 icon 避免文字超出標籤；支援原生 <a> 連結、鍵盤導覽與減少動態
// ============================================================================

const { useState: useCoverState, useEffect: useCoverEffect, useRef: useCoverRef } = React;

function TabIcon({ id }) {
  const props = {
    className: "book-tab__icon",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
  };

  if (id === "explore") {
    return (
      <svg {...props}>
        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
        <line x1="9" y1="3" x2="9" y2="18" />
        <line x1="15" y1="6" x2="15" y2="21" />
      </svg>
    );
  }
  if (id === "tour") {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
    );
  }
  if (id === "match") {
    return (
      <svg {...props}>
        <path d="M12 3l1.8 4.6L18.5 9.5l-4.7 1.9L12 16l-1.8-4.6L5.5 9.5l4.7-1.9L12 3z" />
        <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
      </svg>
    );
  }
  if (id === "events") {
    return (
      <svg {...props}>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <circle cx="12" cy="8" r="0.5" fill="currentColor" />
    </svg>
  );
}

window.LandingCover = function LandingCover({ meta, lang, onToggleLang, onEnterModule }) {
  const isEn = lang === "en";
  const [isOpen, setIsOpen] = useCoverState(false);
  const [openingMod, setOpeningMod] = useCoverState(null);
  const [zoomRect, setZoomRect] = useCoverState(null);
  const [zoomExpanded, setZoomExpanded] = useCoverState(false);

  const bookRef = useCoverRef(null);
  const timersRef = useCoverRef([]);

  const clearAllTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  // 返回封面頁或瀏覽器 pageshow 時，確保封面保持闔上、清除轉場狀態
  useCoverEffect(() => {
    const resetBook = () => {
      clearAllTimers();
      setIsOpen(false);
      setOpeningMod(null);
      setZoomRect(null);
      setZoomExpanded(false);
    };
    window.addEventListener("pageshow", resetBook);
    return () => {
      window.removeEventListener("pageshow", resetBook);
      clearAllTimers();
    };
  }, []);

  const modules = [
    {
      id: "explore",
      cls: "book-tab--explore",
      badgeBg: "#4E2F90",
      badgeFg: "#FFFFFF",
      title: isEn ? "Explore" : "自由探索",
      fullTitle: isEn ? "Free Explore" : "自由探索",
      desc: isEn
        ? "Interactive floorplan × exhibitor guidebook & live sessions"
        : "互動平面圖 × 大會手冊介紹與活動",
    },
    {
      id: "tour",
      cls: "book-tab--tour",
      badgeBg: "#0277BD",
      badgeFg: "#FFFFFF",
      title: isEn ? "Tour" : "主題導覽",
      fullTitle: isEn ? "Themed Tour" : "主題導覽",
      desc: isEn
        ? "Curated routes × booth bookmarks & visit notes"
        : "推薦路線 × 攤位收藏 × 待逛筆記",
    },
    {
      id: "match",
      cls: "book-tab--match",
      badgeBg: "#00836C",
      badgeFg: "#FFFFFF",
      title: isEn ? "AI Match" : "AI媒合",
      fullTitle: isEn ? "AI Matchmaking" : "AI 媒合",
      desc: isEn
        ? "Pick exhibitors and connect to B2B matchmaking"
        : "選定展商串接外部商機媒合網頁",
    },
    {
      id: "events",
      cls: "book-tab--events",
      badgeBg: "#C8267E",
      badgeFg: "#FFFFFF",
      title: isEn ? "Forums" : "論壇活動",
      fullTitle: isEn ? "Forums & Events" : "論壇活動",
      desc: isEn
        ? "Daily schedule × stage locator & calendar export"
        : "議程時間表 × 場地定位 × 加行事曆",
    },
    {
      id: "info",
      cls: "book-tab--info",
      badgeBg: "#F2B418",
      badgeFg: "#3E2500",
      title: isEn ? "Info" : "觀展須知",
      fullTitle: isEn ? "Visitor Info" : "觀展須知",
      desc: isEn
        ? "Transit guide × opening hours & venue facilities"
        : "交通指引 × 開館時間 × 館內公設",
    },
  ];

  const buildModuleHref = (modId) => {
    const params = new URLSearchParams();
    params.set("module", modId);
    if (isEn) params.set("lang", "en");
    return `?${params.toString()}`;
  };

  const handleTabClick = (ev, mod) => {
    // 允許 Ctrl / Cmd / Shift / 中鍵保留原生開新分頁行為
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) {
      return;
    }
    ev.preventDefault();
    if (zoomRect) return;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      onEnterModule(mod.id);
      return;
    }

    clearAllTimers();
    setOpeningMod(mod);
    setIsOpen(true);

    // 階段 1 (0 ~ 600ms)：封面向左立體翻開、右半頁對齊書頁尺寸漸顯平面圖
    // 階段 2 (600 ~ 1140ms)：右半頁順滑放大展開為全幅平面圖畫布並淡出過場字卡
    const tZoomStart = setTimeout(() => {
      if (bookRef.current) {
        const rect = bookRef.current.getBoundingClientRect();
        setZoomRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            setZoomExpanded(true);
          });
        });
      }
    }, 600);

    // 階段 3 (1140ms)：無縫交棒給工作區（先以全幅大平面圖接住，再優雅漸縮平面圖並自右側滑出側欄）
    const tEnter = setTimeout(() => {
      onEnterModule(mod.id, { fromCover: true });
    }, 1140);

    timersRef.current.push(tZoomStart, tEnter);
  };

  const handleCoverClick = () => {
    if (openingMod || zoomRect) return;
    setIsOpen((prev) => !prev);
  };

  const activeBadgeBg = openingMod ? openingMod.badgeBg : "#0D9488";
  const activeBadgeFg = openingMod ? openingMod.badgeFg : "#FFFFFF";
  const insideTitle = openingMod
    ? openingMod.fullTitle
    : isEn
    ? "2027 Interactive Floorplan"
    : "2027 展館互動平面圖";
  const insideSub = openingMod
    ? openingMod.desc
    : isEn
    ? "Tap any bookmark on the right to zoom into 1F / 4F navigation."
    : "點選右側任一書籤，展開全螢幕 1F／4F 互動逛展導覽。";

  return (
    <div className={`cover-shell ${zoomRect ? "is-zooming" : ""}`}>
      {/* 頁首：頂部 3px SCSE 主視覺漸層線 ＋ 官方 Logo ＋ 右上中英文切換 */}
      <header className="w-full bg-white/95 backdrop-blur border-b border-slate-200 shrink-0 sticky top-0 z-30 shadow-xs">
        <div className="h-[3px] w-full scse-top-brand-strip" aria-hidden="true"></div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./assets/scse_logo.png"
              alt="SCSE smartcity.org.tw"
              className="h-8 sm:h-9 w-auto object-contain shrink-0"
            />
            <span className="hidden sm:inline-block h-5 w-px bg-slate-200" aria-hidden="true"></span>
            <span className="hidden sm:inline text-xs font-extrabold text-[#46237F] truncate">
              {isEn ? "2027 Smart Interactive Visitor Guide" : "2027 互動平面圖與動態觀展導覽"}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleLang}
            className="px-3.5 py-1.5 rounded-full bg-[#46237F] hover:bg-[#361964] text-white text-xs font-extrabold shadow-xs transition shrink-0"
          >
            {isEn ? "切換中文" : "EN"}
          </button>
        </div>
      </header>

      {/* 立體手冊主舞台 */}
      <main className="book-stage">
        <p className="stage__hint">
          <span className="stage__chip">
            <span className="stage__chip-dot" aria-hidden="true"></span>
            {isEn ? "Interactive Floorplan Hub" : "互動平面圖導覽入口"}
          </span>
          <span>
            {isEn ? "Tap a bookmark on the right to start" : "點選右側書籤，開始逛展"}
          </span>
        </p>

        <div className="book-wrap">
          <div className={`book ${isOpen ? "is-open" : ""}`} id="book" ref={bookRef}>
            {/* 書頁厚度 */}
            <div className="book__pages" aria-hidden="true"></div>

            {/* 翻開後露出的右半頁內頁：平面圖漸出且 1:1 對齊書頁大小 */}
            <div
              className="book__inside"
              aria-hidden="true"
              onClick={() => {
                if (!openingMod && !zoomRect) setIsOpen(false);
              }}
            >
              <div className="book__inside-spine"></div>
              <div className="book__inside-content">
                <div className="book__inside-head">
                  <span
                    className="book__inside-badge"
                    style={{ background: activeBadgeBg, color: activeBadgeFg }}
                  >
                    {openingMod ? openingMod.fullTitle : "SCSE × NZCE 2027"}
                  </span>
                  <span className="book__inside-floor">TaiNEX 2 · 1F / 4F</span>
                </div>

                <div className="book__inside-mapframe">
                  <img
                    src="./assets/clean_base_1F.png"
                    alt=""
                    className="book__inside-mapimg"
                  />
                </div>

                <div className="book__inside-foot">
                  <div className="book__inside-title">{insideTitle}</div>
                  <div className="book__inside-sub">{insideSub}</div>
                </div>
              </div>
            </div>

            {/* 可翻開的手冊封面（WebP 優先＋JPG 備援，指定寬高避免跳動） */}
            <figure
              className="book__cover"
              onClick={handleCoverClick}
              title={isEn ? "Click cover to peek inside" : "輕點封面可翻開預覽平面圖"}
            >
              <picture>
                <source srcSet="./assets/scse_2027_poster.webp" type="image/webp" />
                <img
                  src="./assets/scse_2027_poster.jpg"
                  alt={
                    isEn
                      ? "2027 Smart City Summit & Expo and Net Zero City Expo Guidebook Cover"
                      : "2027 智慧城市展暨淨零城市展 手冊封面"
                  }
                  width="724"
                  height="1024"
                  decoding="async"
                />
              </picture>
              <span className="book__spine" aria-hidden="true"></span>
              <div className="book__cover-back" aria-hidden="true"></div>
            </figure>

            {/* 右側五色索引書籤導覽（使用 <a> 保留原生連結與無障礙） */}
            <nav
              className="book-tabs"
              aria-label={isEn ? "Guidebook bookmarks" : "手冊功能書籤"}
            >
              <ul>
                {modules.map((m) => {
                  const isSelected = openingMod && openingMod.id === m.id;
                  return (
                    <li key={m.id}>
                      <a
                        className={`book-tab ${m.cls} ${isSelected ? "is-selected" : ""}`}
                        href={buildModuleHref(m.id)}
                        aria-current={isSelected ? "page" : undefined}
                        aria-label={`${m.fullTitle}：${m.desc}`}
                        onClick={(ev) => handleTabClick(ev, m)}
                      >
                        <span className={`book-tab__label ${isEn ? "book-tab__label--en" : ""}`}>
                          {m.title}
                        </span>
                        <span className="book-tab__sub" aria-hidden="true">
                          {m.desc}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>

        <div className="stage__foot-tip">
          {isEn
            ? "Tip: Tap the cover to peek at the floorplan, or pick a bookmark to expand."
            : "小提示：可輕點封面先翻看內頁平面圖，或直接點右側書籤展開全螢幕導覽。"}
        </div>
      </main>

      {/* 右半頁從書頁精準位置「放大展開成全螢幕」的無縫轉場層 */}
      {zoomRect && (
        <div
          className={`book-zoom-portal ${zoomExpanded ? "is-expanded" : ""}`}
          style={{
            top: `${zoomRect.top}px`,
            left: `${zoomRect.left}px`,
            width: `${zoomRect.width}px`,
            height: `${zoomRect.height}px`,
          }}
          aria-hidden="true"
        >
          <div className="book-zoom-portal__head">
            <span
              className="book__inside-badge"
              style={{ background: activeBadgeBg, color: activeBadgeFg }}
            >
              {openingMod ? openingMod.fullTitle : "SCSE × NZCE 2027"}
            </span>
            <span className="book__inside-floor">TaiNEX 2 · 1F / 4F</span>
          </div>

          <div className="book-zoom-portal__mapwrap">
            <img
              src="./assets/clean_base_1F.png"
              alt=""
              className="book-zoom-portal__mapimg"
            />
          </div>

          <div className="book-zoom-portal__foot">
            <div className="book__inside-title">{insideTitle}</div>
            <div className="book__inside-sub">{insideSub}</div>
          </div>
        </div>
      )}
    </div>
  );
};
