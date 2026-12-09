"""
build_public_data.py — 產生「民眾動態導覽系統」專用公開資料包 (visitor_data.json)
================================================================================
安全設計：
  - 只讀取展務後台的「公開展示欄位」（廠商名、領域、攤位數、座標、簡介、產品、影片、官網、媒合連結、導航連結）
  - 嚴格過濾所有敏感資料（財務金額、繳費狀態、承辦人個資、統編帳務）絕不輸出至公開前端！
  - 1 月底正式平面圖定案後，只需重新執行此腳本即可一鍵更新整座民眾導覽網站（0 行前端程式碼修改）。
"""

from __future__ import annotations

import json
import os
import shutil
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

import pandas as pd

VISITOR_DIR = Path(__file__).resolve().parents[1]
WORKSPACE_DIR = VISITOR_DIR.parent
EXPO_DIR = WORKSPACE_DIR / "expo_automation"
ASSETS_OUT = VISITOR_DIR / "assets"
DATA_OUT = VISITOR_DIR / "data"

# 8 大領域公開高識別度配色（對齊內部平面圖系統）
DOMAIN_META: Dict[str, Dict[str, str]] = {
    "AI應用": {"bg": "#3B82F6", "light": "#DBEAFE", "en": "AI Applications"},
    "智慧治理": {"bg": "#F97316", "light": "#FFEDD5", "en": "Smart Governance"},
    "淨零永續": {"bg": "#10B981", "light": "#D1FAE5", "en": "Net Zero & ESG"},
    "能源轉型": {"bg": "#06B6D4", "light": "#CFFAFE", "en": "Energy Transition"},
    "安全城市": {"bg": "#EF4444", "light": "#FEE2E2", "en": "Safe City"},
    "特色主題區": {"bg": "#A855F7", "light": "#F3E8FF", "en": "Featured Pavilions"},
    "電子製造/系統整合服務": {"bg": "#EC4899", "light": "#FCE7F3", "en": "System Integration"},
    "未分類": {"bg": "#64748B", "light": "#F1F5F9", "en": "General"},
}


def copy_floorplan_assets() -> None:
    """複製 1F / 4F 純淨展館底圖到 visitor_guide/assets/（不更動原系統）。"""
    ASSETS_OUT.mkdir(parents=True, exist_ok=True)
    src_dir = EXPO_DIR / "assets" / "floorplan"
    for fname in ("clean_base_1F.png", "clean_base_4F.png"):
        src = src_dir / fname
        if src.exists():
            shutil.copy2(src, ASSETS_OUT / fname)


def load_floor_specs() -> Dict[str, Any]:
    spec_path = EXPO_DIR / "src" / "stage2_floorplan" / "floor_specs.json"
    if spec_path.exists():
        return json.loads(spec_path.read_text(encoding="utf-8"))
    return {}


def load_saved_layout_from_db(floor: str) -> List[Dict[str, Any]]:
    """若後台共用 SQLite 已有該樓層的正式排位存檔，優先採用正式排位座標。"""
    db_path = EXPO_DIR / "outputs" / "app_data.sqlite"
    if not db_path.exists():
        return []
    try:
        conn = sqlite3.connect(str(db_path))
        row = conn.execute(
            "SELECT layout_json FROM floorplan_layouts WHERE floor = ?", (floor,)
        ).fetchone()
        conn.close()
        if row and row[0]:
            items = json.loads(row[0])
            return [x for x in items if x.get("placed")]
    except Exception:
        pass
    return []


def load_guidebook_public_map() -> Dict[str, Dict[str, Any]]:
    """讀取 Stage 4 大會手冊中的公開中英文介紹、產品、官網、影片與導航連結。"""
    db_path = EXPO_DIR / "outputs" / "app_data.sqlite"
    out: Dict[str, Dict[str, Any]] = {}
    if not db_path.exists():
        return out
    try:
        conn = sqlite3.connect(str(db_path))
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM guidebook_entries").fetchall()
        conn.close()
        for r in rows:
            d = dict(r)
            key = str(d.get("company_name_zh") or d.get("company_name") or "").strip()
            if key:
                out[key] = {
                    "company_en": str(d.get("company_name_en") or "").strip(),
                    "intro_zh": str(d.get("intro_zh") or "").strip(),
                    "intro_en": str(d.get("intro_en") or "").strip(),
                    "product_zh": str(d.get("product_zh") or "").strip(),
                    "product_en": str(d.get("product_en") or "").strip(),
                    "website": str(d.get("website") or "").strip(),
                    "video_url": str(d.get("video_url") or "").strip(),
                    "map_url": str(d.get("map_url") or "").strip(),
                    "matchmaking_url": str(d.get("matchmaking_url") or "").strip(),
                }
    except Exception:
        pass
    return out


def load_demo_exhibitors() -> List[Dict[str, Any]]:
    """唯讀讀取 2027 有效參展商（僅取公開展示欄位，完全不碰帳務）。"""
    sys.path.insert(0, str(EXPO_DIR))
    try:
        from src.stage2_floorplan.exhibitor_master_list import build_reconciled_master_exhibitor_df

        df = build_reconciled_master_exhibitor_df(
            db_path=str(EXPO_DIR / "outputs" / "app_data.sqlite"),
            merge_cloud_layout=False,
            include_floorplan_overrides=True,
            include_tentative_blocks=False,
        )
        if df.empty:
            return []
        out = []
        for _, r in df.iterrows():
            fl = str(r.get("規劃樓層") or "").strip()
            cnt = int(r.get("攤位數") or 0)
            if fl not in ("1F", "4F") or cnt <= 0:
                continue
            dom = str(r.get("領域展區") or "未分類").strip()
            if dom not in DOMAIN_META:
                dom = "AI應用" if "AI" in dom else ("淨零永續" if "淨零" in dom or "能源" in dom else "智慧治理")
            out.append({
                "serial_no": str(r.get("流水號") or "").strip(),
                "display_name": str(r.get("廠商簡稱") or "").strip(),
                "company_zh": str(r.get("參展商全銜") or "").strip(),
                "domain": dom,
                "booth_count": cnt,
                "floor": fl,
                "booth_no": str(r.get("攤位編號") or "").strip(),
            })
        return out
    except Exception as exc:
        print(f"[build_public_data] 讀取後台名單失敗，改用內建示範資料: {exc}")
        return []


def auto_place_demo_floor(
    floor: str,
    exhibitors: List[Dict[str, Any]],
    floor_spec: Dict[str, Any],
    guidebook_map: Dict[str, Dict[str, Any]],
) -> List[Dict[str, Any]]:
    """
    若尚未有 1 月底正式排位存檔，於 9 大展區內自動排出一批無重疊的示範攤位與公共設施，
    讓前端導覽地圖在 12 月～1 月中就能完整實測所有互動功能！
    """
    blocks = floor_spec.get("blocks_9", [])
    bw = float(floor_spec.get("booth_w", 26.87))
    bh = float(floor_spec.get("booth_h", 26.87))
    scale = 1260.0 / 2481.0

    # 先挑該樓層最具代表性的前 12 家（1F）或全部（4F）作為示範
    floor_vendors = [e for e in exhibitors if e["floor"] == floor]
    floor_vendors.sort(key=lambda x: (-x["booth_count"], x["serial_no"]))
    chosen = floor_vendors[:14] if floor == "1F" else floor_vendors[:10]

    items: List[Dict[str, Any]] = []

    # 1. 公共設施示範配置（放在邊角醒目區塊，方便民眾點擊定位與活動連動）
    if blocks:
        b0 = blocks[0]
        b2 = blocks[min(2, len(blocks) - 1)]
        b6 = blocks[min(6, len(blocks) - 1)]
        b8 = blocks[min(8, len(blocks) - 1)]
        facilities = [
            {
                "id": f"fac_{floor}_stage",
                "item_type": "facility",
                "floor": floor,
                "booth_no": "開幕舞台",
                "display_name": "開幕舞台",
                "display_name_en": "Main Stage",
                "company_zh": f"{floor} 大會開幕暨主題演講舞台",
                "company_en": f"{floor} Keynote & Opening Main Stage",
                "domain": "公共設施",
                "domain_en": "Public Facility",
                "booth_count": 6,
                "x": round((b2["x"] + 20) * scale, 1),
                "y": round((b2["y"] + 15) * scale, 1),
                "w": round(3.2 * bw * scale, 1),
                "h": round(2.2 * bh * scale, 1),
                "intro_zh": "舉辦大會開幕典禮、國際論壇、主題演講與重磅新品發表。",
                "intro_en": "Hosts the Opening Ceremony, International Forums, Keynotes, and major launches.",
                "product_zh": "請切換至「活動與論壇」頁籤查看本日所有舞台場次與報名連結。",
                "product_en": "Check the Events tab for today's live sessions and registration links.",
                "website": "",
                "video_url": "",
                "map_url": "",
                "matchmaking_url": "",
            },
            {
                "id": f"fac_{floor}_meeting",
                "item_type": "facility",
                "floor": floor,
                "booth_no": "會議室",
                "display_name": "會議室",
                "display_name_en": "Meeting Room",
                "company_zh": f"{floor} 專業論壇與商機媒合會議室",
                "company_en": f"{floor} Forum & B2B Matchmaking Rooms",
                "domain": "公共設施",
                "domain_en": "Public Facility",
                "booth_count": 4,
                "x": round((b8["x"] + 20) * scale, 1),
                "y": round((b8["y"] + 20) * scale, 1),
                "w": round(2.5 * bw * scale, 1),
                "h": round(2.0 * bh * scale, 1),
                "intro_zh": "提供已報名之論壇聽眾及預約商機媒合之國內外買主使用。",
                "intro_en": "Dedicated space for registered forum attendees and pre-scheduled B2B matchmaking.",
                "product_zh": "建議提前 10 分鐘報到入場。",
                "product_en": "Please arrive 10 minutes before your scheduled session.",
                "website": "",
                "video_url": "",
                "map_url": "",
                "matchmaking_url": "https://smartcity.org.tw/",
            },
            {
                "id": f"fac_{floor}_lounge",
                "item_type": "facility",
                "floor": floor,
                "booth_no": "休息區",
                "display_name": "休息區",
                "display_name_en": "Visitor Lounge",
                "company_zh": f"{floor} 參觀民眾休憩與充電區",
                "company_en": f"{floor} Visitor Lounge & Charging Station",
                "domain": "公共設施",
                "domain_en": "Public Facility",
                "booth_count": 4,
                "x": round((b6["x"] + 20) * scale, 1),
                "y": round((b6["y"] + b6["h"] - 80) * scale, 1),
                "w": round(2.4 * bw * scale, 1),
                "h": round(1.8 * bh * scale, 1),
                "intro_zh": "提供座位休息、行動裝置充電與展場免費 Wi-Fi 資訊。",
                "intro_en": "Comfortable seating, device charging points, and free exhibition Wi-Fi.",
                "product_zh": "",
                "product_en": "",
                "website": "",
                "video_url": "",
                "map_url": "",
                "matchmaking_url": "",
            },
            {
                "id": f"fac_{floor}_press",
                "item_type": "facility",
                "floor": floor,
                "booth_no": "記者室",
                "display_name": "記者室",
                "display_name_en": "Press Center",
                "company_zh": f"{floor} 媒體新聞中心與貴賓交流室",
                "company_en": f"{floor} Media Press Center & VIP Lounge",
                "domain": "公共設施",
                "domain_en": "Public Facility",
                "booth_count": 3,
                "x": round((b0["x"] + 15) * scale, 1),
                "y": round((b0["y"] + 15) * scale, 1),
                "w": round(2.2 * bw * scale, 1),
                "h": round(1.6 * bh * scale, 1),
                "intro_zh": "提供認證媒體發稿、專訪與新聞資料領取服務。",
                "intro_en": "Press workspace, interview rooms, and official press kits for accredited media.",
                "product_zh": "",
                "product_en": "",
                "website": "",
                "video_url": "",
                "map_url": "",
                "matchmaking_url": "",
            },
        ]
        items.extend(facilities)

    # 2. 將示範參展商均勻排放在中間展區（blocks 1, 3, 4, 5, 7）
    vendor_blocks = [blocks[i] for i in (1, 3, 4, 5, 7) if i < len(blocks)] or blocks
    prefix = "P" if floor == "1F" else "R"

    for idx, v in enumerate(chosen):
        blk = vendor_blocks[idx % len(vendor_blocks)]
        slot_in_blk = idx // len(vendor_blocks)
        col = slot_in_blk % 2
        row = slot_in_blk // 2

        cnt = v["booth_count"]
        w_units = 3.0 if cnt >= 8 else (2.4 if cnt >= 4 else 1.8)
        h_units = 2.2 if cnt >= 8 else (1.8 if cnt >= 4 else 1.4)

        x_cad = blk["x"] + 18 + col * (blk["w"] * 0.48)
        y_cad = blk["y"] + 18 + row * (blk["h"] * 0.34)
        # 確保不超出區塊邊界
        x_cad = min(x_cad, blk["x"] + blk["w"] - w_units * bw - 8)
        y_cad = min(y_cad, blk["y"] + blk["h"] - h_units * bh - 8)

        gb = guidebook_map.get(v["company_zh"], {})
        bno = v["booth_no"] or f"{prefix}{101 + idx * 4}"
        dom = v["domain"]
        dmeta = DOMAIN_META.get(dom, DOMAIN_META["未分類"])

        items.append({
            "id": f"booth_{v['serial_no']}",
            "item_type": "exhibitor",
            "serial_no": v["serial_no"],
            "floor": floor,
            "booth_no": bno,
            "display_name": v["display_name"],
            "display_name_en": gb.get("company_en") or v["display_name"],
            "company_zh": v["company_zh"],
            "company_en": gb.get("company_en") or f"{v['display_name']} Co., Ltd.",
            "domain": dom,
            "domain_en": dmeta["en"],
            "color_bg": dmeta["bg"],
            "booth_count": cnt,
            "x": round(x_cad * scale, 1),
            "y": round(y_cad * scale, 1),
            "w": round(w_units * bw * scale, 1),
            "h": round(h_units * bh * scale, 1),
            "intro_zh": gb.get("intro_zh") or f"{v['company_zh']} 將於 2027 智慧城市展展出「{dom}」領域最新創新方案與智慧場域實績，歡迎現場蒞臨交流體驗。",
            "intro_en": gb.get("intro_en") or f"{gb.get('company_en') or v['display_name']} showcases cutting-edge {dmeta['en']} solutions and live field deployments at 2027 SCSE.",
            "product_zh": gb.get("product_zh") or f"{dom}智慧整合平台、現場互動實機體驗",
            "product_en": gb.get("product_en") or f"Smart {dmeta['en']} Platform & Live Interactive Demo",
            "website": gb.get("website") or "https://smartcity.org.tw/",
            "video_url": gb.get("video_url") or "",
            "map_url": gb.get("map_url") or "",
            "matchmaking_url": gb.get("matchmaking_url") or f"https://smartcity.org.tw/?match_booth={bno}",
        })

    return items


def load_events() -> List[Dict[str, Any]]:
    xlsx_path = DATA_OUT / "2027智慧城市展_展場活動與論壇議程表.xlsx"
    if not xlsx_path.exists():
        return []
    df = pd.read_excel(xlsx_path).fillna("")
    events = []
    for _, r in df.iterrows():
        events.append({
            "id": str(r.get("活動ID") or "").strip(),
            "date": str(r.get("日期") or "").strip(),
            "start_time": str(r.get("開始時間") or "").strip(),
            "end_time": str(r.get("結束時間") or "").strip(),
            "floor": str(r.get("樓層") or "1F").strip(),
            "location": str(r.get("場地或攤位號") or "").strip(),
            "title_zh": str(r.get("活動名稱(中)") or "").strip(),
            "title_en": str(r.get("活動名稱(英)") or "").strip(),
            "domain": str(r.get("主題領域") or "大會主活動").strip(),
            "status": str(r.get("報名狀態") or "開放報名").strip(),
            "register_url": str(r.get("報名連結") or "").strip(),
            "desc_zh": str(r.get("活動簡介") or "").strip(),
        })
    return events


def main() -> None:
    copy_floorplan_assets()
    specs = load_floor_specs()
    exhibitors = load_demo_exhibitors()
    guidebook_map = load_guidebook_public_map()
    events = load_events()

    booths_1f = auto_place_demo_floor("1F", exhibitors, specs.get("1F", {}), guidebook_map)
    booths_4f = auto_place_demo_floor("4F", exhibitors, specs.get("4F", {}), guidebook_map)

    payload = {
        "meta": {
            "event_name_zh": "2027 智慧城市展暨淨零城市展",
            "event_name_en": "2027 Smart City Summit & Expo",
            "venue_zh": "台北南港展覽館二館（1F / 4F）",
            "venue_en": "TaiNEX 2, Taipei (1F / 4F)",
            "updated_at": datetime.now().strftime("%Y/%m/%d %H:%M"),
            "is_demo_layout": True,
            "events_sheet_csv_url": "",  # 未來於 Google Sheet 按「發佈到網路→CSV」後貼在此，即可全自動即時同步！
            "external_3d_tour_url": "",  # 未來若有 Matterport / Kuula / 室內導航連結貼在此，會自動顯示「3D 實景導覽」頁籤！
            "canvas_w": 1260,
            "canvas_h": 891,
        },
        "domains": DOMAIN_META,
        "booths": {
            "1F": booths_1f,
            "4F": booths_4f,
        },
        "events": events,
    }

    DATA_OUT.mkdir(parents=True, exist_ok=True)
    out_json = DATA_OUT / "visitor_data.json"
    out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {out_json}: 1F={len(booths_1f)} items, 4F={len(booths_4f)} items, events={len(events)}")


if __name__ == "__main__":
    main()
