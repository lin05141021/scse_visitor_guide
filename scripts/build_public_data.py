"""
build_public_data.py — 產生「民眾動態導覽系統」專用公開資料包 (visitor_data.json)
================================================================================
安全設計：
  - 只讀取展務後台的「公開展示欄位」（廠商名、領域、攤位數、座標、中英文簡介、產品、影片、官網）
  - 嚴格過濾所有敏感資料（財務金額、繳費狀態、承辦人手機/Email、統編帳務）絕不輸出至公開前端！
  - 自動排除測試公司（測試公司、Cloe、TES中華電信 等）
  - 支援直接讀取本機 SQLite (`active_tele` + `stage4_guidebook_entries`) 與選配 `--guidebook-xlsx` 9 欄 Excel
"""

from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path
from typing import Any, Dict, List

import pandas as pd

VISITOR_DIR = Path(__file__).resolve().parents[1]
WORKSPACE_DIR = VISITOR_DIR.parent
EXPO_DIR = WORKSPACE_DIR / "expo_automation"
ASSETS_OUT = VISITOR_DIR / "assets"
DATA_OUT = VISITOR_DIR / "data"

sys.path.insert(0, str(EXPO_DIR))

from src.stage1_finance.payment_matcher import separate_reconciliation_records  # noqa: E402
from src.stage1_finance.tele_parser import load_tele  # noqa: E402
from src.stage2_floorplan.exhibitor_master_list import build_reconciled_master_exhibitor_df  # noqa: E402
from src.stage4_guidebook.visitor_guide_exporter import (  # noqa: E402
    build_visitor_guide_payload,
    load_guidebook_public_map_from_db,
    load_guidebook_public_map_from_xlsx,
)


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


def load_exhibitors_from_master_df(db_path: str) -> List[Dict[str, Any]]:
    df = build_reconciled_master_exhibitor_df(
        db_path=db_path,
        merge_cloud_layout=False,
        include_floorplan_overrides=True,
        include_tentative_blocks=False,
    )
    if df.empty:
        return []
    out: List[Dict[str, Any]] = []
    for _, r in df.iterrows():
        fl = str(r.get("規劃樓層") or "").strip()
        cnt = int(r.get("攤位數") or 0)
        if cnt <= 0:
            continue
        if fl not in ("1F", "4F"):
            fl = "1F"
        out.append({
            "serial_no": str(r.get("流水號") or "").strip(),
            "display_name": str(r.get("廠商簡稱") or "").strip(),
            "company_name": str(r.get("參展商全銜") or "").strip(),
            "area_domain": str(r.get("領域展區") or "未分類").strip(),
            "booth_count": cnt,
            "floor": fl,
            "booth_no": str(r.get("攤位編號") or "").strip(),
        })
    return out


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


def verify_zero_overlap(booths_by_floor: Dict[str, List[Dict[str, Any]]]) -> List[str]:
    """驗證同一樓層所有攤位與設施皆無幾何重疊。"""
    overlaps: List[str] = []
    for fl, items in booths_by_floor.items():
        for i in range(len(items)):
            a = items[i]
            ax1, ay1, ax2, ay2 = a["x"], a["y"], a["x"] + a["w"], a["y"] + a["h"]
            for j in range(i + 1, len(items)):
                b = items[j]
                bx1, by1, bx2, by2 = b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"]
                if ax1 < bx2 - 0.5 and ax2 > bx1 + 0.5 and ay1 < by2 - 0.5 and ay2 > by1 + 0.5:
                    overlaps.append(f"{fl}: {a['display_name']}({a['booth_no']}) <-> {b['display_name']}({b['booth_no']})")
    return overlaps


def load_exhibitors_from_tele_xls(tele_xls_path: str) -> List[Dict[str, Any]]:
    """直接從最新 77 欄（或 76 欄）展務系統 .xls 讀取有效參展商（自動排除退展、測試列與純活動費）。"""
    recs = load_tele(tele_xls_path)
    elig, _excl = separate_reconciliation_records(recs, exclusions=[])
    out: List[Dict[str, Any]] = []
    for r in elig:
        cnt = int(r.get("booth_count") or 0)
        if cnt <= 0:
            continue
        fl = str(r.get("floor") or "").strip()
        if fl not in ("1F", "4F"):
            dom_s = str(r.get("domain") or "")
            fl = "4F" if any(k in dom_s for k in ("淨零", "永續", "韌性", "新創", "特色主題")) else "1F"
        out.append({
            "serial_no": str(r.get("serial_no") or "").strip(),
            "display_name": str(r.get("display_name") or "").strip(),
            "company_name": str(r.get("company_name") or "").strip(),
            "company_name_en": str(r.get("company_name_en") or "").strip(),
            "area_domain": str(r.get("domain") or "未分類").strip(),
            "booth_count": cnt,
            "floor": fl,
            "booth_no": str(r.get("booth_no") or "").strip(),
            "website": str(r.get("website") or "").strip(),
        })
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description="Build public visitor_data.json for 2027 SCSE Visitor Guide")
    parser.add_argument("--tele-xls", default="", help="Optional path to latest tele2027 .xls export")
    parser.add_argument("--guidebook-xlsx", default="", help="Optional path to 9-column Guide Book Excel export")
    args = parser.parse_args()

    copy_floorplan_assets()
    db_path = str(EXPO_DIR / "outputs" / "app_data.sqlite")
    specs = load_floor_specs()
    if args.tele_xls:
        exhibitors = load_exhibitors_from_tele_xls(args.tele_xls)
    else:
        exhibitors = load_exhibitors_from_master_df(db_path)
    events = load_events()

    gb_map = load_guidebook_public_map_from_db(db_path)
    if args.guidebook_xlsx:
        xlsx_map = load_guidebook_public_map_from_xlsx(args.guidebook_xlsx)
        gb_map.update(xlsx_map)

    out_json = DATA_OUT / "visitor_data.json"
    existing_meta = {}
    if out_json.is_file():
        try:
            existing_meta = json.loads(out_json.read_text(encoding="utf-8")).get("meta", {})
        except Exception:
            existing_meta = {}

    payload = build_visitor_guide_payload(
        eligible_records=exhibitors,
        floor_specs=specs,
        events=events,
        extra_guidebook_map=gb_map,
        existing_meta=existing_meta,
        include_unmatched_filled_gb=True,
    )

    overlaps = verify_zero_overlap(payload["booths"])
    DATA_OUT.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    b1 = [x for x in payload["booths"]["1F"] if x["item_type"] == "exhibitor"]
    b4 = [x for x in payload["booths"]["4F"] if x["item_type"] == "exhibitor"]
    filled = [x for x in (b1 + b4) if x.get("has_guidebook_copy")]
    vids = [x for x in filled if x.get("video_url")]
    print(
        f"Generated {out_json}: 1F={len(b1)} exhibitors (+4 fac), 4F={len(b4)} exhibitors (+4 fac), "
        f"real_guidebook_copy={len(filled)}, with_video={len(vids)}, events={len(events)}, overlaps={len(overlaps)}"
    )
    if overlaps:
        print("OVERLAP_WARNINGS:", overlaps[:10])


if __name__ == "__main__":
    main()
