// ============================================================================
// InfoPanel.jsx — 模組 5：ℹ️ 觀展須知（交通、入場、Wi-Fi ＋ 館內設施快速定位）
// ============================================================================

window.InfoPanel = function InfoPanel({ lang, floor, booths, onLocateFacility }) {
  const isEn = lang === "en";
  const facilities = (booths || []).filter((b) => b.item_type === "facility");

  const cards = [
    {
      icon: "🕙",
      title: isEn ? "Opening Hours & Admission" : "開放時間與入場須知",
      items: isEn
        ? [
            "Dates: Mar 16–19, 2027 (Tue–Fri)",
            "Hours: 10:00 – 18:00 (Last day until 17:00)",
            "Scan pre-registration QR code at the entrance for fast entry.",
          ]
        : [
            "展期：2027 年 3 月 16 日（二）至 3 月 19 日（五）",
            "時間：10:00 – 18:00（最後一日至 17:00，閉館前 30 分鐘停止入場）",
            "憑預登 QR Code 或現場換證入場，建議先完成線上預登。",
          ],
    },
    {
      icon: "🚇",
      title: isEn ? "Transit to TaiNEX 2" : "交通指引（南港展覽館二館）",
      items: isEn
        ? [
            "MRT Blue / Brown Line → Nangang Exhibition Center Station, Exit 1 (3-min walk).",
            "HSR / TRA → Transfer to MRT Blue Line at Nangang Station (1 stop).",
            "Underground parking via Jingmao 2nd Rd.",
          ]
        : [
            "捷運：板南線／文湖線「南港展覽館站」1 號出口步行約 3 分鐘。",
            "高鐵／台鐵：南港站轉乘捷運板南線 1 站即達。",
            "開車：可停放二館地下停車場（經貿二路入口）。",
          ],
    },
    {
      icon: "🏢",
      title: isEn ? "1F ↔ 4F Floor Guide" : "1F ⇄ 4F 展區與動線",
      items: isEn
        ? [
            "1F (P/Q Zone): AI Applications, Smart Governance, Safe City, Energy.",
            "4F (R/S Zone): Net Zero City Expo, Featured Pavilions, Robotics & Forums.",
            "Escalators & elevators on East/West corridors; restrooms at all 4 corners.",
          ]
        : [
            "1F（P/Q 區）：AI 應用、智慧治理、安全城市、能源轉型、開幕舞台。",
            "4F（R/S 區）：淨零城市展、特色主題館、機器人與論壇會議室。",
            "手扶梯與無障礙電梯在東西兩側主廊道；洗手間位於四角落服務區。",
          ],
    },
    {
      icon: "📶",
      title: isEn ? "Free Wi-Fi & Services" : "免費 Wi-Fi 與現場服務",
      items: isEn
        ? [
            "Free Venue Wi-Fi: SCSE_2027_Free",
            "Info Desk, Luggage Storage & First Aid: 1F Main Lobby.",
            "Charging & Rest Area: Tap facility buttons above to locate on map.",
          ]
        : [
            "展場免費 Wi-Fi：請連線大會現場公告之免費 SSID。",
            "服務台、寄物處、急救站：位於 1F 主入口大廳。",
            "座位休息與充電區：可直接點上方「設施快速定位」在地圖上查看！",
          ],
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-extrabold text-white">
          ℹ️ {isEn ? "Visitor Essential Info" : "觀展須知與設施定位"}
        </h2>
        <p className="text-[11px] text-slate-400 mt-0.5">
          {isEn ? "Tap a facility below to pinpoint it on the map." : "點擊下方場館設施，旁邊平面圖會直接高亮定位！"}
        </p>
      </div>

      {/* 本樓層公共設施快速定位 */}
      {facilities.length > 0 && (
        <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700 space-y-2">
          <div className="text-[11px] font-extrabold text-amber-300">
            📍 {isEn ? `${floor} Facility Locator` : `${floor} 館內設施快速定位`}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {facilities.map((fac) => (
              <button
                key={fac.id}
                onClick={() => onLocateFacility(fac)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-700 border border-slate-700 hover:border-amber-400/60 text-xs font-bold text-slate-200 text-left transition"
              >
                📍 {isEn ? fac.display_name_en : fac.display_name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 四大懶人包卡片 */}
      <div className="space-y-2.5">
        {cards.map((c) => (
          <div key={c.title} className="p-3 rounded-xl bg-slate-800/50 border border-slate-800 space-y-1.5">
            <div className="text-xs font-extrabold text-teal-300 flex items-center gap-1.5">
              <span>{c.icon}</span>
              <span>{c.title}</span>
            </div>
            <ul className="space-y-1 text-[11.5px] text-slate-300 leading-relaxed list-disc pl-4">
              {c.items.map((txt, i) => (
                <li key={i}>{txt}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
