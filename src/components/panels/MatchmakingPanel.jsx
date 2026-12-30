// ============================================================================
// MatchmakingPanel.jsx — 模組 3：🤝 AI 媒合（雙欄互動示意介面 ＋ 點擊推薦廠商展開平面圖指引）
// ============================================================================
// 設計說明：
//   • 預設進入「AI 媒合」時平面圖收合、側邊欄位放大為雙欄互動對話介面（供廠商後續串接之示意 UI）。
//   • 左欄：AI 採購與合作顧問對話區（含「3 Turns Max」、範例需求一鍵切換、掃描名片模擬與對話輸入）。
//   • 右欄：名片背景卡 ＋ Top 3 推薦與合作發想（動態對應本屆 1F/4F 真實參展攤位）。
//   • 點擊任一推薦廠商或「開啟平面圖指引」時，自動展開互動平面圖並切換樓層、高亮定位該攤位。
//   • 嚴格不含內部「一對一媒合」預約按鈕。
// ============================================================================

window.MatchmakingPanel = function MatchmakingPanel({
  lang,
  floor,
  selectedBooth,
  allBooths,
  booths,
  mapOpen,
  onToggleMapOpen,
  onOpenBoothOnMap,
  externalMatchBaseUrl,
  guideBaseUrl,
}) {
  const { useState, useMemo } = React;
  const isEn = lang === "en";

  const exhibitorPool = useMemo(() => {
    const src = (allBooths && allBooths.length ? allBooths : booths) || [];
    return src.filter((b) => b.item_type === "exhibitor");
  }, [allBooths, booths]);

  const findRealBooth = (keywords, fallbackIdx) => {
    const kws = Array.isArray(keywords) ? keywords : [keywords];
    for (const kw of kws) {
      const hit = exhibitorPool.find((b) =>
        `${b.display_name || ""} ${b.company_zh || ""} ${b.booth_no || ""}`.includes(kw)
      );
      if (hit) return hit;
    }
    return exhibitorPool[fallbackIdx % Math.max(exhibitorPool.length, 1)] || null;
  };

  // 三組內建情境（皆直接對應平面圖真實 1F / 4F 參展攤位，點了就能打開平面圖指引）
  const SCENARIOS = useMemo(() => ({
    edge_ai: {
      id: "edge_ai",
      chipZh: "邊緣 AI 視覺與系統整合",
      chipEn: "Edge AI Vision & SI",
      userPromptZh: "我們想找智慧製造與城市治理用的低延遲邊緣 AI 視覺推論與系統整合方案。",
      userPromptEn: "We are looking for low-latency Edge AI visual inference & system integration solutions.",
      aiReplyZh: "已依您的需求完成本屆 2027 參展商比對！右側已展開契合度最高的 Top 3 推薦廠商與雙贏合作提案，點擊任一廠商即可直接開啟平面圖指引。",
      aiReplyEn: "Matched against 2027 exhibitors! Check the Top 3 recommendations on the right and click any vendor to open the floorplan guide.",
      matches: [
        {
          rank: 1,
          score: 96,
          booth: findRealBooth(["綠捷能", "R125"], 0),
          fallbackName: "綠捷能智控 (HiPower)",
          reasonZh: "本場展出 MVSS 主權 AI 影像推論引擎與 ViDA.ai 智慧治理平台，支援低延遲邊緣視覺辨識與多算力調度。",
          reasonEn: "Showcasing MVSS Sovereign AI Video Inference Engine & ViDA.ai for low-latency edge computer vision.",
          proposalZh: "共同投標智慧製造／智慧城市 AOI 視覺專案、邊緣設備預載主權 AI 推論模組並採算力計費合作。",
          proposalEn: "Co-bid smart city & AOI edge vision projects with pre-loaded Sovereign AI inference modules.",
          tagZh: "已標註優先洽談",
          tagEn: "Priority Match",
        },
        {
          rank: 2,
          score: 93,
          booth: findRealBooth(["鴻海", "P105"], 1),
          fallbackName: "鴻海精密工業",
          reasonZh: "具備完整 AI 伺服器、智慧製造平台與城市級數位孿生落地經驗，可承接大型場域系統整合。",
          reasonEn: "Full-stack AI server, smart manufacturing, and city-scale digital twin integration expertise.",
          proposalZh: "對接智慧工廠產線自動化升級、聯合開發智慧城市 AI 算力底座與海外輸出方案。",
          proposalEn: "Partner on smart factory automation upgrades and joint AI compute infrastructure rollouts.",
          tagZh: "1F 核心 AI 展區",
          tagEn: "1F Core AI Zone",
        },
        {
          rank: 3,
          score: 90,
          booth: findRealBooth(["凌群", "P137"], 2),
          fallbackName: "凌群電腦",
          reasonZh: "深耕大型金融、公部門系統整合與 AI 代理應用，提供高可靠度跨系統串接與維運服務。",
          reasonEn: "Proven enterprise & public-sector SI capabilities with reliable AI agent deployment.",
          proposalZh: "整合貴司垂直領域知識庫與生成式 AI 客服／維運代理，加速政府與企業標案交付。",
          proposalEn: "Combine domain knowledge with GenAI service agents to accelerate enterprise delivery.",
          tagZh: "系統整合強項",
          tagEn: "Enterprise SI",
        },
      ],
    },
    net_zero: {
      id: "net_zero",
      chipZh: "淨零儲能與能源管理",
      chipEn: "Net Zero & Energy",
      userPromptZh: "我們園區需要導入表後儲能、虛擬電廠（VPP）調度與企業碳排監測整合方案。",
      userPromptEn: "Our industrial park needs behind-the-meter battery storage, VPP, and carbon monitoring.",
      aiReplyZh: "已鎖定 4F 淨零永續與能源轉型重點展商！右側列出 Top 3 高契合度廠商與合作切入點，點擊即可開啟 4F 平面圖定位。",
      aiReplyEn: "Matched top 4F Net Zero & Energy exhibitors! Click any Top 3 match to open the 4F floorplan guide.",
      matches: [
        {
          rank: 1,
          score: 97,
          booth: findRealBooth(["安瑟樂威", "R117"], 3),
          fallbackName: "安瑟樂威 (Ancillary Power)",
          reasonZh: "國內領先虛擬電廠（VPP）聚合商與再生能源售電業者，專精 AIoT 分散式能源管理與表後儲能削峰。",
          reasonEn: "Leading Taiwan VPP aggregator specializing in AIoT energy management and battery storage.",
          proposalZh: "協助園區建置表後儲能與需量反應系統，並參與台電電力交易平台創造額外輔助服務收益。",
          proposalEn: "Deploy behind-the-meter storage & demand response to join power market trading for new revenue.",
          tagZh: "4F 能源焦點",
          tagEn: "4F Energy Spotlight",
        },
        {
          rank: 2,
          score: 92,
          booth: findRealBooth(["查爾斯", "R133"], 4),
          fallbackName: "查爾斯科技",
          reasonZh: "專注淨零永續數位監測與智慧節能場域應用，協助企業快速盤點能耗熱點與減碳績效。",
          reasonEn: "Focused on Net Zero digital monitoring and smart energy efficiency across enterprise sites.",
          proposalZh: "導入園區即時能耗儀表板與 ESG 碳盤查自動化匯報，縮短減碳查證時程。",
          proposalEn: "Deploy real-time energy dashboards and automated ESG carbon accounting workflows.",
          tagZh: "淨零永續專區",
          tagEn: "Net Zero Zone",
        },
        {
          rank: 3,
          score: 89,
          booth: findRealBooth(["台灣光奕", "R137"], 5),
          fallbackName: "台灣光奕",
          reasonZh: "提供綠能節電與低碳硬體整合解決方案，適合工廠、商辦與公共建築節能改造專案。",
          reasonEn: "Low-carbon energy hardware solutions ideal for factories, offices, and public buildings.",
          proposalZh: "以節能績效保證（ESCO）模式合作推動建築節能改造，降低初期資本支出。",
          proposalEn: "Co-develop building retrofits under ESCO energy-saving performance models.",
          tagZh: "低碳改造方案",
          tagEn: "Low-Carbon Retrofit",
        },
      ],
    },
    telecom_5g: {
      id: "telecom_5g",
      chipZh: "5G 專網與智慧城市平台",
      chipEn: "5G Private Network",
      userPromptZh: "我們在評估 5G 企業專網、智慧交通影像回傳與跨場域物聯網管理平台。",
      userPromptEn: "Evaluating 5G private networks, smart mobility telemetry, and multi-site IoT platforms.",
      aiReplyZh: "已為您篩選 1F 指標電信與智慧城市整合商，右側 Top 3 推薦皆可直接點擊展開 1F 平面圖定位！",
      aiReplyEn: "Selected top 1F telecom & smart city integrators—click any match to launch the 1F map guide.",
      matches: [
        {
          rank: 1,
          score: 96,
          booth: findRealBooth(["中華電信", "P109"], 0),
          fallbackName: "中華電信企業客戶分公司",
          reasonZh: "擁有全國最完整 5G 企業專網、雲網融合與智慧交通／智慧醫療落地實績。",
          reasonEn: "Nationwide 5G private network, cloud-network convergence, and proven smart mobility cases.",
          proposalZh: "以 5G 專網＋雲端 AI 影像分析打包成場域訂閱服務，加速跨縣市智慧場域複製。",
          proposalEn: "Bundle 5G private network + cloud AI video analytics as a turnkey multi-site subscription.",
          tagZh: "1F 核心大攤",
          tagEn: "1F Flagship Booth",
        },
        {
          rank: 2,
          score: 94,
          booth: findRealBooth(["遠傳", "P113"], 1),
          fallbackName: "遠傳電信",
          reasonZh: "聚焦 5G 大人物（大數據、AI、物聯網）與綠色資通訊，打造多項城市級治理與能源管理平台。",
          reasonEn: "Strong 5G Big-Data/AI/IoT portfolio with green ICT and city-level governance platforms.",
          proposalZh: "結合遠傳智慧城市平台與貴司端點感測器，共同開拓市政智慧路口與能源管理標案。",
          proposalEn: "Integrate sensors into Far EasTone's smart city platform for municipal mobility & energy bids.",
          tagZh: "智慧治理實績",
          tagEn: "Smart City Cases",
        },
        {
          rank: 3,
          score: 91,
          booth: findRealBooth(["台灣大", "P133"], 2),
          fallbackName: "台灣大哥大",
          reasonZh: "提供 5G 專網、企業 AI 轉型顧問與智慧移動充電生態系，彈性支援跨產業整合。",
          reasonEn: "Offers 5G private networks, enterprise AI advisory, and smart mobility ecosystems.",
          proposalZh: "合作推出 5G 專網＋邊緣應用體驗方案，鎖定智慧園區與電動車充電站營運商。",
          proposalEn: "Co-launch 5G + edge packages tailored for smart parks and EV charging operators.",
          tagZh: "跨業生態整合",
          tagEn: "Ecosystem SI",
        },
      ],
    },
  }), [exhibitorPool]);

  const [scenarioId, setScenarioId] = useState("edge_ai");
  const [inputText, setInputText] = useState("");
  const [cardScanned, setCardScanned] = useState(false);
  const [customTurns, setCustomTurns] = useState([]);
  const [expandedProposalRank, setExpandedProposalRank] = useState(1);

  const activeScenario = SCENARIOS[scenarioId] || SCENARIOS.edge_ai;
  const turnsUsed = 1 + customTurns.length;
  const maxTurns = 3;

  const handleSelectScenario = (nextId) => {
    setScenarioId(nextId);
    setCustomTurns([]);
    setExpandedProposalRank(1);
    window.VisitorTracker?.track("matchmaking_click", {
      module: "match",
      floor: floor || "1F",
      lang,
      target_id: `demo_scenario_${nextId}`,
      target_name: SCENARIOS[nextId]?.chipZh || nextId,
    });
  };

  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    const q = inputText.trim();
    if (!q || turnsUsed >= maxTurns) return;

    // 依關鍵字即時切換示意推薦組，讓體驗更像真實 AI 顧問
    let nextSc = scenarioId;
    if (/儲能|能源|淨零|綠電|碳|太陽|電力|vpp|esg|energy|net/i.test(q)) {
      nextSc = "net_zero";
    } else if (/5g|電信|專網|交通|通訊|telecom|network/i.test(q)) {
      nextSc = "telecom_5g";
    } else if (/ai|視覺|aoi|半導體|製造|軟體|代理|edge|vision/i.test(q)) {
      nextSc = "edge_ai";
    }
    if (nextSc !== scenarioId) {
      setScenarioId(nextSc);
      setExpandedProposalRank(1);
    }

    const scObj = SCENARIOS[nextSc];
    const top1Name = scObj.matches[0]?.booth?.display_name || scObj.matches[0]?.fallbackName || "";
    const replyText = isEn
      ? `Got it! Updated Top 3 matches for "${q}"—check #1 ${top1Name} on the right and click to open the floorplan guide.`
      : `收到！已針對「${q}」重新微調右側 Top 3 推薦與合作發想（首推：${top1Name}），點選廠商即可立即開啟平面圖指引！`;

    setCustomTurns((prev) => [...prev, { user: q, ai: replyText }]);
    setInputText("");
  };

  const handleOpenVendorGuide = (matchItem) => {
    const targetBooth = matchItem.booth || exhibitorPool[0] || null;
    if (!targetBooth) return;
    window.VisitorTracker?.track("matchmaking_click", {
      module: "match",
      floor: targetBooth.floor || floor || "1F",
      lang,
      target_id: targetBooth.booth_no || targetBooth.id,
      target_name: targetBooth.display_name || targetBooth.company_zh || matchItem.fallbackName,
      domain: targetBooth.domain || "",
      extra: `ai_match_rank_${matchItem.rank}`,
    });
    if (onOpenBoothOnMap) {
      onOpenBoothOnMap(targetBooth);
    }
  };

  const isSelectedExhibitor = selectedBooth && selectedBooth.item_type === "exhibitor";
  const externalHref = window.VisitorHelpers?.buildExternalMatchUrl({
    baseUrl: externalMatchBaseUrl,
    floor: isSelectedExhibitor ? (selectedBooth.floor || floor || "1F") : (floor || "1F"),
    boothNo: isSelectedExhibitor ? (selectedBooth.booth_no || "") : "",
    lang,
    returnUrl: guideBaseUrl,
  }) || "";

  // ── 畫面 A：已開啟平面圖指引模式（左側滑出平面圖，右側顯示指引卡與 Top 3 快速切換） ──
  if (mapOpen) {
    return (
      <div className="space-y-4 vg-match-enter">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-[#2A1B4D]">
              {isEn ? "AI Matchmaking Guide" : "AI 推薦攤位指引"}
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F7F3] text-[#00897B] text-[10.5px] font-bold">
              {isEn ? "Map Open" : "平面圖已展開"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleMapOpen && onToggleMapOpen(false)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F1F5FA] hover:bg-[#E2E8F0] text-[#2A1B4D] font-bold text-[11px] transition"
            title={isEn ? "Collapse Floorplan to Left" : "將平面圖收合回左側，展開雙欄對話"}
          >
            ◀ {isEn ? "Collapse Map" : "收合平面圖"}
          </button>
        </div>

        {/* 目前定位廠商指引卡 */}
        {isSelectedExhibitor && (
          <div className="p-4 rounded-2xl bg-[#F0FDF9] border border-[#00B08B]/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#00897B]">
                📍 {isEn ? "Guided Exhibitor" : "目前平面圖指引"} • {selectedBooth.floor} {selectedBooth.booth_no}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#00897B] text-white text-[10px] font-bold">
                {selectedBooth.floor}
              </span>
            </div>
            <div>
              <div className="text-base font-extrabold text-[#2A1B4D]">
                {isEn ? selectedBooth.display_name_en : selectedBooth.display_name}
              </div>
              <div className="text-xs text-slate-500">
                {isEn ? selectedBooth.company_en : selectedBooth.company_zh}
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {isEn ? (selectedBooth.product_en || selectedBooth.intro_en) : (selectedBooth.product_zh || selectedBooth.intro_zh)}
            </p>
          </div>
        )}

        {/* 快速切換 Top 3 推薦廠商定位 */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-extrabold text-slate-700">
              {isEn ? "Top 3 AI Matches — Tap to Locate" : "AI Top 3 推薦廠商（點擊切換平面圖定位）"}
            </div>
            <span className="text-[10.5px] font-bold text-[#00897B]">Top 3 Matches</span>
          </div>
          {activeScenario.matches.map((m) => {
            const b = m.booth;
            const isActive = b && selectedBooth?.id === b.id;
            const bName = b ? (isEn ? b.display_name_en : b.company_zh || b.display_name) : m.fallbackName;
            return (
              <button
                key={m.rank}
                type="button"
                onClick={() => handleOpenVendorGuide(m)}
                className={`w-full text-left p-3.5 rounded-xl border transition space-y-1.5 ${
                  isActive
                    ? "bg-[#F0FDF9] border-[#00897B] shadow-xs"
                    : "bg-white border-slate-200 hover:border-[#00B08B]/60 hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-extrabold text-xs sm:text-sm text-slate-900 truncate">
                    {m.rank}. {bName}
                  </div>
                  <span className="text-xs font-extrabold text-[#00897B] shrink-0">
                    {m.score}% {isEn ? "Match" : "契合"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 truncate">
                    {b ? `${b.floor} ${b.booth_no}` : ""}
                  </span>
                  <span className={`font-bold ${isActive ? "text-[#00897B]" : "text-[#46237F]"}`}>
                    {isActive
                      ? (isEn ? "✓ Highlighted on Map" : "✓ 已於地圖標示")
                      : (isEn ? "📍 Locate on Map →" : "📍 切換地圖指引 →")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ── 畫面 B：預設全幅雙欄 AI 媒合示意介面（平面圖滑收至左側，展開對話區 ＋ 右側 Top 3 推薦廠商） ──
  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto gap-4 vg-match-enter">
      {/* 頂部精簡工具列（桌機版由最左側停靠條展開平面圖；手機版於左上角提供左滑展開按鈕） */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/80 shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onToggleMapOpen && onToggleMapOpen(true)}
            className="md:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[#2A1B4D] font-extrabold text-xs shadow-2xs"
          >
            ◀ {isEn ? "Map" : "展開平面圖"}
          </button>
          <h2 className="text-base sm:text-lg font-extrabold text-[#2A1B4D]">
            {isEn ? "AI B2B Matchmaking" : "AI 商機媒合顧問"}
          </h2>
          <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F3] text-[#00897B] text-[11px] font-bold">
            {isEn ? "Dual-Pane Interactive" : "雙欄互動介面"}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10.5px] font-semibold">
            {isEn ? "Preview Mockup" : "功能示意畫面"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {externalHref && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs transition"
            >
              {isEn ? "External Portal ↗" : "外部媒合頁 ↗"}
            </a>
          )}
        </div>
      </div>

      {/* 主雙欄容器：左欄對話視窗 ＋ 右欄名片背景卡與 Top 3 推薦廠商 */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ① 左側：AI 採購與合作顧問對話區 */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col min-h-[380px] shadow-2xs">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 shrink-0">
            <h3 className="text-sm sm:text-[15px] font-extrabold text-[#0B7285] leading-snug">
              {isEn
                ? "① AI Sourcing & Partnership Advisor Chat"
                : "① 左側：AI 採購與合作顧問對話區"}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F7F3] text-[#00897B] text-[11px] font-bold shrink-0">
              {turnsUsed}/{maxTurns} Turns Max
            </span>
          </div>

          {/* 快速情境切換（方便展示不同主題媒合） */}
          <div className="flex items-center gap-1.5 flex-wrap pt-2.5 pb-2 shrink-0">
            <span className="text-[11px] font-bold text-slate-400">
              {isEn ? "Sample topics:" : "情境試玩："}
            </span>
            {Object.values(SCENARIOS).map((sc) => {
              const active = sc.id === scenarioId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                    active
                      ? "bg-[#00897B] text-white shadow-2xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                  }`}
                >
                  {isEn ? sc.chipEn : sc.chipZh}
                </button>
              );
            })}
          </div>

          {/* 對話氣泡捲動區 */}
          <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1">
            {/* AI 開場 */}
            <div className="flex justify-start">
              <div className="max-w-[88%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[#F1F5F9] text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                <span className="font-extrabold text-slate-800">AI：</span>
                {isEn
                  ? "Welcome! What kind of smart city or net-zero solution are you looking for today, or what technology would you like to promote?"
                  : "歡迎！請問您今天想尋找哪類型的解決方案，或想推廣自家技術？"}
              </div>
            </div>

            {/* 來賓預設提問 */}
            <div className="flex justify-end">
              <div className="max-w-[86%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-[#E6F7F3] text-[#065F46] text-xs sm:text-[13px] leading-relaxed">
                <span className="font-extrabold">{isEn ? "Visitor: " : "來賓："}</span>
                {isEn ? activeScenario.userPromptEn : activeScenario.userPromptZh}
              </div>
            </div>

            {/* AI 推薦引導回覆 */}
            <div className="flex justify-start">
              <div className="max-w-[90%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[#F1F5F9] text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                <span className="font-extrabold text-slate-800">AI：</span>
                {isEn ? activeScenario.aiReplyEn : activeScenario.aiReplyZh}
              </div>
            </div>

            {/* 使用者自行輸入之追加輪次 */}
            {customTurns.map((t, idx) => (
              <React.Fragment key={idx}>
                <div className="flex justify-end">
                  <div className="max-w-[86%] px-3.5 py-2.5 rounded-2xl rounded-tr-sm bg-[#E6F7F3] text-[#065F46] text-xs sm:text-[13px] leading-relaxed">
                    <span className="font-extrabold">{isEn ? "Visitor: " : "來賓："}</span>
                    {t.user}
                  </div>
                </div>
                <div className="flex justify-start">
                  <div className="max-w-[90%] px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[#F1F5F9] text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                    <span className="font-extrabold text-slate-800">AI：</span>
                    {t.ai}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>

          {/* 底部輸入列：掃描名片按鈕 ＋ 對話輸入欄（還原示意圖配置） */}
          <form onSubmit={handleSendMessage} className="pt-3 border-t border-slate-100 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCardScanned((v) => !v)}
              className={`inline-flex items-center gap-1 px-3 py-2 rounded-full text-xs font-extrabold shrink-0 transition ${
                cardScanned
                  ? "bg-[#065F46] text-white"
                  : "bg-[#15803D] hover:bg-[#166534] text-white"
              }`}
              title={isEn ? "Simulate Business Card Scan" : "點擊模擬掃描名片帶入背景卡"}
            >
              📷 {isEn ? (cardScanned ? "Scanned ✓" : "Scan Card") : (cardScanned ? "已掃描 ✓" : "掃描名片")}
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={turnsUsed >= maxTurns}
              placeholder={
                turnsUsed >= maxTurns
                  ? (isEn ? "Demo 3 turns reached — switch topic above" : "已達 3 輪示意對話，可點上方情境重置")
                  : (isEn ? "Tap camera to scan card or enter your needs..." : "點擊相機圖示上傳名片或輸入您的需求...")
              }
              className="flex-1 min-w-0 px-3 py-2 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#00897B]"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || turnsUsed >= maxTurns}
              className="px-3.5 py-2 rounded-full bg-[#46237F] hover:bg-[#351A62] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-xs shrink-0 transition"
            >
              {isEn ? "Send" : "送出"}
            </button>
          </form>
        </section>

        {/* ② 右側：名片背景卡 ＋ Top 3 推薦與合作發想 */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col min-h-[380px] shadow-2xs">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 shrink-0">
            <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-900 leading-snug">
              {isEn
                ? "② Card Profile + Top 3 Matches & Proposals"
                : "② 右側：名片背景卡 ＋ Top 3 推薦與合作發想"}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#15803D] text-white text-[11px] font-extrabold shrink-0">
              Top 3 Matches
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pt-3 space-y-3 pr-1">
            {/* 模擬掃描名片背景卡 */}
            {cardScanned && (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-extrabold text-slate-800 truncate">
                    🪪 {isEn ? "Scanned Card: Alex Chen · Sourcing Director" : "名片背景卡：陳志明｜智慧製造採購協理"}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {isEn
                      ? "Focus: Edge AI Inspection, Smart Factory, Net Zero ESG"
                      : "關注主題：低延遲邊緣 AI、智慧能源管理、系統整合合作"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCardScanned(false)}
                  className="text-slate-400 hover:text-slate-600 font-bold px-1 shrink-0"
                >
                  ✕
                </button>
              </div>
            )}

            {/* 提示說明：點推薦廠商打開平面圖指引 */}
            <div className="px-3 py-2 rounded-xl bg-[#F5F3FF] border border-[#46237F]/15 text-[11.5px] text-[#46237F] font-semibold flex items-center justify-between gap-2">
              <span>
                💡 {isEn
                  ? "Click any recommended exhibitor below to open the floorplan guide."
                  : "點擊下方任一推薦廠商或「開啟平面圖指引」，即可展開平面圖並定位該攤位。"}
              </span>
            </div>

            {/* Top 3 推薦卡片列表 */}
            {activeScenario.matches.map((m) => {
              const b = m.booth;
              const isTop1 = m.rank === 1;
              const isProposalOpen = expandedProposalRank === m.rank;
              const displayTitle = b
                ? (isEn ? (b.company_en || b.display_name_en) : (b.company_zh || b.display_name))
                : m.fallbackName;
              const boothBadge = b ? `${b.floor} ${b.booth_no}` : "";

              return (
                <div key={m.rank} className="space-y-2">
                  <div
                    className={`p-3.5 rounded-xl border transition ${
                      isTop1
                        ? "bg-[#ECFAF6] border-[#00B08B]/45"
                        : "bg-white border-slate-200 hover:border-[#00B08B]/50"
                    }`}
                  >
                    {/* 第一列：廠商名稱 ＋ 契合度百分比 */}
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenVendorGuide(m)}
                        className="text-left group min-w-0"
                      >
                        <div className="text-sm font-extrabold text-slate-900 group-hover:text-[#46237F] transition leading-snug">
                          {m.rank}. {displayTitle}
                        </div>
                        {boothBadge && (
                          <div className="text-[11px] font-bold text-[#00897B] mt-0.5">
                            📍 {boothBadge}
                          </div>
                        )}
                      </button>
                      <span className="text-sm font-black text-[#00897B] shrink-0">
                        {m.score}% {isEn ? "Match" : "契合"}
                      </span>
                    </div>

                    {/* 契合原因 */}
                    <p className="text-xs text-slate-700 leading-relaxed mt-2">
                      <span className="font-bold text-slate-800">
                        {isEn ? "Match Reason: " : "契合原因："}
                      </span>
                      {isEn ? m.reasonEn : m.reasonZh}
                    </p>

                    {/* 動作膠囊列：AI 發想合作可能 ＋ 開啟平面圖指引 */}
                    <div className="flex items-center gap-2 flex-wrap mt-3">
                      <button
                        type="button"
                        onClick={() => setExpandedProposalRank(isProposalOpen ? 0 : m.rank)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11.5px] font-extrabold transition ${
                          isProposalOpen
                            ? "bg-[#00796B] text-white"
                            : "bg-[#00897B] hover:bg-[#00796B] text-white"
                        }`}
                      >
                        ✨ {isEn ? "AI Partnership Idea" : "AI 發想合作可能"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenVendorGuide(m)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#46237F] hover:bg-[#351A62] text-white text-[11.5px] font-extrabold transition shadow-2xs"
                      >
                        📍 {isEn ? "Open Floorplan Guide" : "開啟平面圖指引"}
                      </button>

                      <span className="px-2.5 py-1 rounded-full bg-[#D7F3EB] text-[#0F766E] text-[11px] font-bold">
                        ✓ {isEn ? m.tagEn : m.tagZh}
                      </span>
                    </div>
                  </div>

                  {/* AI 雙贏合作提案卡片（仿照參考圖灰底卡片，可點擊切換展開） */}
                  {isProposalOpen && (
                    <div className="px-3.5 py-3 rounded-xl bg-[#F3F4F6] border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                      <span className="font-extrabold text-slate-900">
                        ✨ {isEn ? "AI Win-Win Proposal: " : "AI 雙贏合作提案："}
                      </span>
                      {isEn ? m.proposalEn : m.proposalZh}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
