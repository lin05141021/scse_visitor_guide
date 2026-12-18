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
    <div className="space-y-5">
      <div className="pb-3 border-b border-slate-100">
        <h2 className="text-base font-extrabold text-[#2A1B4D]">
          {isEn ? "Visitor Essential Info" : "觀展須知與設施定位"}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          {isEn ? "Tap a facility below to pinpoint it on the map." : "點擊下方場館設施，旁邊平面圖會直接高亮定位。"}
        </p>
      </div>

      {/* 本樓層公共設施快速定位（去外框改淡底膠囊按鈕） */}
      {facilities.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-extrabold text-[#46237F] flex items-center gap-2">
            <span className="w-1 h-3.5 rounded-full bg-[#46237F] inline-block"></span>
            <span>{isEn ? `${floor} Facility Locator` : `${floor} 館內設施快速定位`}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {facilities.map((fac) => (
              <button
                key={fac.id}
                onClick={() => onLocateFacility(fac)}
                className="px-3 py-1.5 rounded-full bg-[#F3EEF9] hover:bg-[#46237F] text-[#46237F] hover:text-white text-xs font-bold transition"
              >
                📍 {isEn ? fac.display_name_en : fac.display_name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 無外框四大懶人包區塊（細水平分隔線＋主視覺強調色條） */}
      <div className="divide-y divide-slate-100">
        {cards.map((c, idx) => {
          const barColors = ["#00A0DF", "#46237F", "#00B08B", "#C8267E"];
          const titleColors = ["text-[#0277BD]", "text-[#46237F]", "text-[#00897B]", "text-[#C8267E]"];
          return (
            <div key={c.title} className="py-3.5 space-y-1.5">
              <div className={`text-xs sm:text-sm font-extrabold flex items-center gap-2 ${titleColors[idx % 4]}`}>
                <span className="w-1 h-3.5 rounded-full inline-block" style={{ backgroundColor: barColors[idx % 4] }}></span>
                <span>{c.title}</span>
              </div>
              <ul className="space-y-1 text-xs text-slate-600 leading-relaxed list-disc pl-5">
                {c.items.map((txt, i) => (
                  <li key={i}>{txt}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
};
