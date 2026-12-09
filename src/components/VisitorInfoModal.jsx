// ============================================================================
// VisitorInfoModal.jsx — 觀展懶人包彈窗（開館時間、捷運交通、館內 Wi-Fi、1F⇄4F 動線）
// 【React 教學重點：Modal（彈窗元件）模式 — 點背景關閉 + e.stopPropagation() 防止點卡片誤關】
// ============================================================================

window.VisitorInfoModal = function VisitorInfoModal({ isOpen, lang, onClose }) {
  if (!isOpen) return null;
  const isEn = lang === "en";

  const cards = [
    {
      icon: "🕙",
      title: isEn ? "Opening Hours" : "參觀時間與入場須知",
      items: isEn
        ? [
            "Exhibition Dates: Mar 23–26, 2027 (Tue–Fri)",
            "Hours: 10:00 – 18:00 (Last day closes at 17:00)",
            "Last admission 30 minutes before closing; scan QR code at entrance.",
          ]
        : [
            "展期：2027 年 3 月（依大會公告為準）",
            "開放時間：10:00 – 18:00（最後一日至 17:00，閉館前 30 分鐘停止入場）",
            "憑預登 QR Code 或現場換證入場，建議先於線上完成登錄免排隊。",
          ],
    },
    {
      icon: "🚇",
      title: isEn ? "Getting Here (TaiNEX 2)" : "交通指引（南港展覽館二館）",
      items: isEn
        ? [
            "MRT Bannan (Blue) / Wenhu (Brown) Line → Nangang Exhibition Center Station, Exit 1 (3-min walk).",
            "High Speed Rail / TRA → Transfer to Blue Line at Nangang Station (1 stop).",
            "Underground parking available via Jingmao 2nd Rd.",
          ]
        : [
            "捷運：板南線（藍線）／文湖線（棕線）至「南港展覽館站」1 號出口步行約 3 分鐘。",
            "高鐵／台鐵：於南港站轉乘捷運板南線 1 站即達。",
            "開車：可停放南港展覽館二館地下停車場（經貿二路入口）。",
          ],
    },
    {
      icon: "🏢",
      title: isEn ? "1F ↔ 4F Floor Navigation" : "1F ⇄ 4F 樓層與民生設施動線",
      items: isEn
        ? [
            "1F (P/Q Zone): AI Applications, Smart Governance, Safe City, Energy Transition.",
            "4F (R/S Zone): Net Zero City Expo, Featured Pavilions, Robotics & Startups.",
            "Escalators & elevators are located on the East and West corridors; restrooms & water dispensers near all 4 corners.",
          ]
        : [
            "1F 展場（P、Q 區）：AI 應用、智慧治理、安全城市、能源轉型、開幕舞台。",
            "4F 展場（R、S 區）：淨零城市展、特色主題館、AI 機器人、國際館與論壇會議室。",
            "手扶梯／無障礙電梯位於東西兩側主廊道；洗手間與飲水機設於四角落服務區。",
          ],
    },
    {
      icon: "📶",
      title: isEn ? "Venue Free Wi-Fi & Services" : "展場免費 Wi-Fi 與現場服務",
      items: isEn
        ? [
            "Free Wi-Fi SSID: SCSE_2027_Free (No password / quick portal login).",
            "Info Desk & Luggage Storage: 1F Main Lobby Entrance.",
            "Charging & Rest Area: Tap 📍 Visitor Lounge on the map to locate.",
          ]
        : [
            "展場免費 Wi-Fi：請連線大會現場公告之免費 SSID。",
            "大會服務台／寄物處／急救站：位於 1F 主入口大廳兩側。",
            "充電與座位休息區：可直接於地圖上方點「📍 休息區」快速定位。",
          ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div>
            <h2 className="text-base font-extrabold text-white">
              ℹ️ {isEn ? "Visitor Essential Guide" : "觀展懶人包（交通・入場・樓層・設施）"}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {isEn ? "TaiNEX 2 • Quick reference for your visit" : "南港展覽館二館（1F / 4F）快速查詢"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold"
          >
            ✕
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cards.map((c) => (
            <div key={c.title} className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/80 space-y-2">
              <div className="text-sm font-extrabold text-teal-300 flex items-center gap-1.5">
                <span>{c.icon}</span>
                <span>{c.title}</span>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {c.items.map((txt, i) => (
                  <li key={i}>{txt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
