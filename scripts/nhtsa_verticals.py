#!/usr/bin/env python3
"""Build RV and powersports lookup files from public NHTSA and CPSC data."""

from __future__ import annotations

import json
import os
import re
import zipfile
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

from update_nhtsa import (
    RAW_DIR,
    ROOT,
    YEAR_MAX,
    YEAR_MIN,
    clean_model_raw,
    clean_summary,
    display_model,
    format_date,
    http_get,
    iter_rows,
    log,
    make_title,
    resolve_pdfs,
    seed_pdf_cache,
    slugify,
    write_json,
)

OUT_DIR = ROOT / "data" / "generated"
PUBLIC_DATA = ROOT / "public" / "data"
RECALL_ZIP = "FLAT_RCL_POST_2010.zip"
RECALL_URL = os.environ.get(
    "NHTSA_RECALL_URL",
    f"https://static.nhtsa.gov/odi/ffdd/rcl/{RECALL_ZIP}",
)
CPSC_URL = os.environ.get(
    "CPSC_RECALL_URL",
    "https://www.saferproducts.gov/RestWebServices/Recall?format=json",
)

RV_MAKE_ALIASES = {
    "FOREST RIVER": "Forest River",
    "KEYSTONE": "Keystone",
    "KEYSTONE RV": "Keystone",
    "JAYCO": "Jayco",
    "JAYCO TRAVEL TRAILER": "Jayco",
    "JAYCO TRAVEL TRAILERS": "Jayco",
    "JAYCO FIFTH WHEEL": "Jayco",
    "JAYCO CLASS C MOTORHOME": "Jayco",
    "JAYCO CLASS A MOTORHOME": "Jayco",
    "JAYCO CAMPING TRAILER": "Jayco",
    "WINNEBAGO": "Winnebago",
    "WINNEBAGO OF INDIANA": "Winnebago",
    "THOR": "Thor Motor Coach",
    "THOR MOTOR": "Thor Motor Coach",
    "THOR MOTOR COACH": "Thor Motor Coach",
    "NEWMAR": "Newmar",
    "GRAND DESIGN": "Grand Design",
    "COACHMEN": "Coachmen",
    "AIRSTREAM": "Airstream",
    "HEARTLAND": "Heartland",
    "TIFFIN": "Tiffin",
    "TIFFINU": "Tiffin",
    "DUTCHMEN": "Dutchmen",
    "ENTEGRA": "Entegra",
    "CRUISER RV": "Cruiser RV",
    "CRUISER": "Cruiser RV",
    "FLEETWOOD": "Fleetwood",
    "HOLIDAY RAMBLER": "Holiday Rambler",
    "GULF STREAM": "Gulf Stream",
    "PLEASURE WAY": "Pleasure-Way",
    "DYNAMAX": "Dynamax",
    "HIGHLAND RIDGE": "Highland Ridge",
    "HIGHLAND RIDGE TT": "Highland Ridge",
    "HIGHLAND RIDGE FW": "Highland Ridge",
    "STARCRAFT": "Starcraft",
    "STARCRAFT RV TT": "Starcraft",
    "STARCRAFT RV FW": "Starcraft",
    "LANCE": "Lance",
    "LANCE CAMPER": "Lance",
    "BRINKLEY RV": "Brinkley",
    "NEXUS": "Nexus",
    "ROADTREK": "Roadtrek",
    "KZRV": "KZ",
    "KZ": "KZ",
    "PALOMINO": "Palomino",
    "SPORTSMEN": "Sportsmen",
    "MONACO COACH": "Monaco",
    "AMERICAN COACH": "American Coach",
    "COUNTRY COACH": "Country Coach",
    "TRIPLE E RV": "Triple E",
    "RENEGADE RV": "Renegade",
    "NUCAMP": "nuCamp",
}

PS_MAKE_ALIASES = {
    "HARLEY-DAVIDSON": "Harley-Davidson",
    "HARLEY DAVIDSON": "Harley-Davidson",
    "HARLEY-DAVIDSON/LIVEWIRE": "Harley-Davidson",
    "HARLEY-DAVIDSON /LIVEWIRE": "Harley-Davidson",
    "INDIAN": "Indian Motorcycle",
    "INDIAN MOTORCYCLE": "Indian Motorcycle",
    "CAN-AM": "Can-Am",
    "CAN AM": "Can-Am",
    "CAN-AM SPYDER": "Can-Am",
    "BRP": "Can-Am",
    "POLARIS": "Polaris",
    "YAMAHA": "Yamaha",
    "KAWASAKI": "Kawasaki",
    "SUZUKI": "Suzuki",
    "KTM": "KTM",
    "DUCATI": "Ducati",
    "DUCATI PERFORMANCE": "Ducati",
    "TRIUMPH": "Triumph",
    "TRIUMPH/DATATOOL": "Triumph",
    "BMW": "BMW Motorrad",
    "BMW MOTORRAD": "BMW Motorrad",
    "ARCTIC CAT": "Arctic Cat",
    "CFMOTO": "CFMoto",
    "CF MOTO": "CFMoto",
    "HONDA": "Honda",
    "HONDA MOTORCYCLE": "Honda",
    "VICTORY": "Victory",
}

SKIP_MAKES = {
    "FOREST RIVER BUS",
    "STARCRAFT BUS",
    "HORTON AMBULANCE",
    "BRAUN AMBULANCES",
}

JUNK_MODELS = {
    "UNKNOWN",
    "ALL",
    "OTHER",
    "N/A",
    "NA",
    "NONE",
    "MOTORHOME",
    "TRAVEL TRAILER",
    "FIFTH WHEEL",
    "FIFTH WHEELS",
    "SUZUKI MOTORCYCLE",
    "HONDA MOTORCYCLE",
}

ACCESSORY_RE = re.compile(
    r"(?ix)\b("
    r"accessory|aftermarket|saddlebag|footpeg|graphics|harness\ kit|"
    r"tonneau|alloy\ wheel|rear\ carrier|fairing\ lowers|inverted\ forks|"
    r"brake\ lever|helmet|apparel"
    r")\b"
)

HONDA_CAR_MODELS = {
    "ACCORD", "ACCORD CROSSTOUR", "ACCORD FHEV", "ACCORD HYBRID", "ACCORD PLUG-IN HYBRID",
    "CIVIC", "CIVIC GX", "CIVIC HATCHBACK", "CIVIC HATCHBACK HYBRID", "CIVIC HYBRID",
    "CIVIC NGV", "CIVIC SI", "CIVIC TYPE R", "CR-V", "CR-V FUEL CELL EV", "CR-V HYBRID",
    "CR-Z", "CR-Z HYBRID", "CROSSTOUR", "CRX", "ELEMENT", "FIT", "FIT EV", "HR-V",
    "INSIGHT", "ODYSSEY", "PASSPORT", "PILOT", "PRELUDE", "PROLOGUE", "RIDGELINE",
    "S2000", "CLARITY", "CLARITY ELECTRIC", "CLARITY FUEL CELL", "CLARITY PLUG-IN HYBRID",
    "FCX", "FCX CLARITY", "FCV", "EV PLUS",
}

HONDA_PS_RE = re.compile(
    r"(?i)(?:^|[^A-Z0-9])("
    r"CBR|CRF|CR\d|GROM|REBEL|RUCKUS|METROPOLITAN|GOLD\ WING|AFRICA\ TWIN|"
    r"SHADOW|VTX|NC\d|CB\d|XR\d|TRX|FOURTRAX|RANCHER|FOREMAN|RUBICON|"
    r"PIONEER|TALON|MONTESA|PCX|FORZA|ADV\d|SCL\d|VT\d|VFR|FURY|"
    r"STATELINE|INTERSTATE|SABRE|VALKYRIE|SILVER\ WING|SUPER\ CUB|"
    r"MONKEY|NAVI|TRAIL\d|TRANSALP|HORNET|CMX|CTX|ST\d|GL\d|NRX|"
    r"NSA|NSS|NT\d|NPS|NHX|PS\d|SA\d|SH\d|CH\d|CHF|CN\d|FSC|"
    r"RVT|VF\d|VTR|SXS|BIG\ RED|MUV|ATC|SPORTRAX|RINCON|RECON"
    r")"
)

BMW_PS_RE = re.compile(
    r"(?ix)("
    r"\bR\s?\d{3,4}|\bS\s?\d{3,4}|\bF\s?\d{3,4}|\bG\s?\d{3}|"
    r"\bK\s?\d{3,4}|\bC\s?\d{3}|\bCE\s?\d|\bR\ NINE|\bNINE\ T|"
    r"\bHP[24]\b|\bMOTORRAD\b|\bSCOOTER\b"
    r")"
)

SUZUKI_CAR_MODELS = {
    "XL7", "XL-7", "GRAND VITARA", "GRAND VITARA XL-7", "GRAND VITARA XL7",
    "FORENZA", "SX4", "RENO", "SIDEKICK", "SIDEKICK SPORT", "AERIO", "SWIFT",
    "ESTEEM", "VERONA", "VITARA", "EQUATOR", "KIZASHI", "KAZASHI", "SAMURAI",
    "X90",
}

SUZUKI_PS_RE = re.compile(
    r"(?ix)("
    r"GSX|HAYABUSA|V-?STROM|BURGMAN|KINGQUAD|KING\ QUAD|QUADRACER|QUADSPORT|"
    r"QUADMASTER|EIGER|OZARK|VINSON|KATANA|BANDIT|BOULEVARD|BOULVARD|"
    r"INTRUDER|DR-?Z|DR\d|RM-?Z|RM\d|LT-?[AFRZ]|LTZ|LTA|SV\d|GSF|GS\d|"
    r"DL\d|AN\d|UH\d|GW\d|VZ\d|VL\d|VLR|VS\d|LS\d|TU\d|RV\d|GZ\d|"
    r"C90|C109|M109|SUZUKI\ MOTORCYCLE"
    r")"
)

TRIUMPH_CAR_RE = re.compile(
    r"(?ix)\b(GT6|STAG|SPITFIRE|TR[2-8]|HERALD|VITESSE|DOLOMITE|MARK\ IV|2000)\b"
)

BRP_BOAT_RE = re.compile(
    r"(?ix)\b(SPEEDSTER|WAKE|CHALLENGER|UTOPIA|ISLANDIA|SEA-?DOO|PONTOON)\b"
)

CPSC_BRANDS = (
    ("ARCTIC CAT", "Arctic Cat"),
    ("CAN-AM", "Can-Am"),
    ("CAN AM", "Can-Am"),
    ("CFMOTO", "CFMoto"),
    ("CF MOTO", "CFMoto"),
    ("POLARIS", "Polaris"),
    ("KAWASAKI", "Kawasaki"),
    ("YAMAHA", "Yamaha"),
    ("SUZUKI", "Suzuki"),
    ("HONDA", "Honda"),
    ("KTM", "KTM"),
)

CPSC_TYPE_RE = re.compile(
    r"(?i)(all[- ]terrain|\batvs?\b|\butvs?\b|side[- ]by[- ]sides?|"
    r"recreational off[- ]road|\brovs?\b|snowmobiles?|off[- ]road motorcycles?)"
)

YEAR_RANGE_RE = re.compile(r"\b(19|20)\d{2}\b")


def normalize_make(raw: str) -> str:
    return re.sub(r"\s+", " ", (raw or "").strip().upper())


def parse_year(raw: str) -> int | None:
    raw = (raw or "").strip()
    if not raw.isdigit():
        return None
    year = int(raw)
    if year == 9999:
        return None
    if YEAR_MIN <= year <= YEAR_MAX:
        return year
    return None


def is_junk_model(make_key: str, display_make: str, model: str) -> bool:
    upper = model.upper().strip()
    if not upper or upper in JUNK_MODELS:
        return True
    make_names = {make_key, display_make.upper(), display_make.upper().replace("-", " ")}
    if upper in make_names:
        return True
    if upper.replace(" ", "") in {name.replace(" ", "").replace("-", "") for name in make_names}:
        return True
    if ACCESSORY_RE.search(upper):
        return True
    if upper.isdigit() and len(upper) == 4:
        return True
    return False


def honda_is_powersports(model: str) -> bool:
    upper = model.upper()
    if upper in HONDA_CAR_MODELS:
        return False
    if any(upper.startswith(car + " ") for car in HONDA_CAR_MODELS):
        return False
    return bool(HONDA_PS_RE.search(upper))


def bmw_is_powersports(model: str) -> bool:
    return bool(BMW_PS_RE.search(model.upper()))


def suzuki_is_powersports(model: str) -> bool:
    upper = model.upper()
    if upper in SUZUKI_CAR_MODELS:
        return False
    return bool(SUZUKI_PS_RE.search(upper))


def classify_row(make_raw: str, model_raw: str) -> tuple[str, str, str] | None:
    make_key = normalize_make(make_raw)
    if make_key in SKIP_MAKES:
        return None
    model = clean_model_raw(model_raw)
    if make_key in RV_MAKE_ALIASES:
        display = RV_MAKE_ALIASES[make_key]
        if is_junk_model(make_key, display, model):
            return None
        return ("rv", display, model)
    if make_key not in PS_MAKE_ALIASES:
        return None
    display = PS_MAKE_ALIASES[make_key]
    if is_junk_model(make_key, display, model):
        return None
    if make_key in {"HONDA", "HONDA MOTORCYCLE"} and not honda_is_powersports(model):
        return None
    if make_key in {"BMW", "BMW MOTORRAD"} and not bmw_is_powersports(model):
        return None
    if make_key == "SUZUKI" and not suzuki_is_powersports(model):
        return None
    if make_key in {"TRIUMPH", "TRIUMPH/DATATOOL"} and TRIUMPH_CAR_RE.search(model):
        return None
    if make_key == "BRP" and BRP_BOAT_RE.search(model):
        return None
    if make_key == "BRP" and not re.search(r"(?i)can-?am|spyder|ryker|outlander|renegade|commander|defender|maverick", model):
        return None
    return ("powersports", display, model)


def vehicle_key(year: int, make_slug: str, model_slug: str) -> str:
    return f"{year}|{make_slug}|{model_slug}"


def clip(text: str, limit: int) -> str:
    text = (text or "").strip()
    if len(text) <= limit:
        return text
    return text[: limit - 3].rsplit(" ", 1)[0] + "..."


def download_recalls(force: bool = False) -> Path | None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    dest = RAW_DIR / RECALL_ZIP
    if dest.exists() and dest.stat().st_size > 1000 and not force:
        log(f"cached {RECALL_ZIP} ({dest.stat().st_size:,} bytes)")
        return dest
    log(f"downloading {RECALL_URL}")
    try:
        data = http_get(RECALL_URL, timeout=180)
        if len(data) < 1000 or not data.startswith(b"PK"):
            raise RuntimeError(f"{RECALL_ZIP} download was not a zip ({len(data)} bytes)")
        dest.write_bytes(data)
        log(f"saved {RECALL_ZIP} ({dest.stat().st_size:,} bytes)")
        return dest
    except Exception as exc:
        log(f"WARNING: recalls zip download failed after retries: {exc}")
        if dest.exists() and dest.stat().st_size > 1000:
            log(f"WARNING: using previously downloaded {RECALL_ZIP}")
            return dest
        log("WARNING: preserving previously committed recall data for RV and powersports")
        return None


def iter_recall_rows(zip_path: Path):
    with zipfile.ZipFile(zip_path) as zf:
        names = [n for n in zf.namelist() if n.lower().endswith(".txt")]
        if not names:
            raise RuntimeError(f"no txt member in {zip_path}")
        with zf.open(names[0]) as fh:
            for raw in fh:
                try:
                    line = raw.decode("utf-8").rstrip("\r\n")
                except UnicodeDecodeError:
                    line = raw.decode("latin-1").rstrip("\r\n")
                if not line:
                    continue
                parts = line.split("\t")
                if len(parts) < 23:
                    continue
                yield parts


def empty_vehicle(year: int, display_make: str, model_disp: str) -> dict:
    make_slug = slugify(display_make)
    model_slug = slugify(model_disp)
    return {
        "year": year,
        "make": display_make,
        "model": model_disp,
        "makeSlug": make_slug,
        "modelSlug": model_slug,
        "bulletinIds": [],
        "recallIds": [],
        "cpscIds": [],
    }


def add_id(bucket: list, value: str) -> None:
    if value not in bucket:
        bucket.append(value)


def read_json(path: Path, default):
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text())
    except json.JSONDecodeError:
        return default


def restore_vehicle_links(catalog: dict, vertical: str, field: str) -> None:
    previous = read_json(OUT_DIR / vertical / "vehicles.json", [])
    if not isinstance(previous, list):
        return
    restored = 0
    for row in previous:
        if not isinstance(row, dict):
            continue
        ids = row.get(field) or []
        if not ids:
            continue
        year = row.get("year")
        display_make = row.get("make") or ""
        model_disp = row.get("model") or ""
        make_slug = row.get("makeSlug") or slugify(display_make)
        model_slug = row.get("modelSlug") or slugify(model_disp)
        if not year or not make_slug or not model_slug:
            continue
        vkey = vehicle_key(int(year), make_slug, model_slug)
        entry = catalog.get(vkey)
        if entry is None:
            entry = empty_vehicle(int(year), display_make, model_disp)
            catalog[vkey] = entry
        for value in ids:
            add_id(entry[field], value)
        restored += 1
    log(f"preserved {field} on {restored} previously committed {vertical} vehicles")


def build_verticals(zip_paths: list[Path], recall_zip: Path | None, resolve: bool = True) -> dict:
    catalogs = {"rv": {}, "powersports": {}}
    bulletins = {"rv": {}, "powersports": {}}
    recalls = {"rv": {}, "powersports": {}}
    rows = 0
    kept = 0

    for zip_path in zip_paths:
        log(f"verticals parsing {zip_path.name}")
        for parts in iter_rows(zip_path):
            rows += 1
            nid, _repl, added, tsb, comm_date, campaign, ctype, make, model, year, comps, mfr_sys, _sub, summary = parts[:14]
            classified = classify_row(make, model)
            if not classified:
                continue
            year_n = parse_year(year)
            if year_n is None:
                continue
            vertical, display_make, model_clean = classified
            model_disp = display_model(model_clean)
            make_slug = slugify(display_make)
            model_slug = slugify(model_disp)
            if not model_slug:
                continue
            kept += 1
            vkey = vehicle_key(year_n, make_slug, model_slug)
            catalog = catalogs[vertical]
            entry = catalog.get(vkey)
            if entry is None:
                entry = empty_vehicle(year_n, display_make, model_disp)
                catalog[vkey] = entry
            add_id(entry["bulletinIds"], nid)

            store = bulletins[vertical]
            prog = store.get(nid)
            if prog is None:
                summary_clean = clean_summary(summary)
                prog = {
                    "id": nid,
                    "tsb": (tsb or "").strip(),
                    "campaign": (campaign or "").strip(),
                    "type": (ctype or "").strip(),
                    "dateAdded": format_date(added),
                    "communicationDate": format_date(comm_date),
                    "summary": clip(summary_clean, 1400),
                    "title": make_title(summary_clean, (tsb or "").strip()),
                    "components": set(),
                    "vehicles": {},
                }
                store[nid] = prog
            if comps:
                for piece in comps.split(","):
                    piece = piece.strip()
                    if piece:
                        prog["components"].add(piece)
            if mfr_sys and mfr_sys.strip():
                prog["components"].add(mfr_sys.strip())
            prog["vehicles"][vkey] = {
                "key": vkey,
                "year": year_n,
                "make": display_make,
                "model": model_disp,
                "makeSlug": make_slug,
                "modelSlug": model_slug,
            }

    log(f"vertical TSB rows scanned {rows:,}; kept product rows {kept:,}")

    preserve_recalls = recall_zip is None
    if preserve_recalls:
        log("WARNING: recalls feed unavailable; keeping previously committed NHTSA recall files")
        for vertical in ("rv", "powersports"):
            restore_vehicle_links(catalogs[vertical], vertical, "recallIds")
    else:
        recall_rows = 0
        recall_kept = 0
        for parts in iter_recall_rows(recall_zip):
            recall_rows += 1
            camp = (parts[1] or "").strip()
            make = parts[2]
            model = parts[3]
            year = parts[4]
            mfr_camp = (parts[5] or "").strip()
            component = (parts[6] or "").strip()
            rtype = (parts[10] or "").strip()
            report_date = format_date(parts[15] if len(parts) > 15 else "")
            defect = clean_summary(parts[19] if len(parts) > 19 else "")
            consequence = clean_summary(parts[20] if len(parts) > 20 else "")
            remedy = clean_summary(parts[21] if len(parts) > 21 else "")
            notes = clean_summary(parts[22] if len(parts) > 22 else "")
            do_not_drive = (parts[27] if len(parts) > 27 else "").strip()
            park_outside = (parts[28] if len(parts) > 28 else "").strip()
            if rtype and rtype != "V":
                continue
            classified = classify_row(make, model)
            if not classified:
                continue
            year_n = parse_year(year)
            if year_n is None or not camp:
                continue
            vertical, display_make, model_clean = classified
            model_disp = display_model(model_clean)
            make_slug = slugify(display_make)
            model_slug = slugify(model_disp)
            if not model_slug:
                continue
            recall_kept += 1
            vkey = vehicle_key(year_n, make_slug, model_slug)
            catalog = catalogs[vertical]
            entry = catalog.get(vkey)
            if entry is None:
                entry = empty_vehicle(year_n, display_make, model_disp)
                catalog[vkey] = entry
            add_id(entry["recallIds"], camp)
            store = recalls[vertical]
            rec = store.get(camp)
            if rec is None:
                rec = {
                    "id": camp,
                    "mfrCampaign": mfr_camp,
                    "component": component,
                    "date": report_date,
                    "defect": clip(defect, 700),
                    "consequence": clip(consequence, 400),
                    "remedy": clip(remedy, 500),
                    "notes": clip(notes, 280),
                    "doNotDrive": do_not_drive.upper() == "YES",
                    "parkOutside": park_outside.upper() == "YES",
                    "url": f"https://www.nhtsa.gov/recalls?nhtsaId={camp}",
                    "vehicles": {},
                }
                store[camp] = rec
            rec["vehicles"][vkey] = {
                "key": vkey,
                "year": year_n,
                "make": display_make,
                "model": model_disp,
                "makeSlug": make_slug,
                "modelSlug": model_slug,
            }

        log(f"recall rows scanned {recall_rows:,}; kept vehicle rows {recall_kept:,}")

    cpsc_by_vertical = {"rv": [], "powersports": []}
    preserve_cpsc = False
    try:
        cpsc_by_vertical["powersports"] = attach_cpsc(catalogs["powersports"])
    except Exception as exc:
        preserve_cpsc = True
        log(f"WARNING: CPSC feed failed after retries: {exc}")
        log("WARNING: preserving previously committed CPSC recall data")
        previous_cpsc = read_json(OUT_DIR / "powersports" / "cpsc.json", [])
        cpsc_by_vertical["powersports"] = previous_cpsc if isinstance(previous_cpsc, list) else []
        restore_vehicle_links(catalogs["powersports"], "powersports", "cpscIds")
        restore_vehicle_links(catalogs["rv"], "rv", "cpscIds")

    if resolve:
        seed_pdf_cache()
        for vertical in ("rv", "powersports"):
            resolve_pdfs(list(bulletins[vertical].values()))

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    summary = {}
    for vertical in ("rv", "powersports"):
        summary[vertical] = write_vertical(
            vertical,
            catalogs[vertical],
            recalls[vertical],
            cpsc_by_vertical[vertical],
            generated_at,
            rows,
            bulletins[vertical],
            preserve_recalls=preserve_recalls,
            preserve_cpsc=preserve_cpsc,
        )
    return summary


def attach_cpsc(catalog: dict) -> list[dict]:
    log(f"downloading {CPSC_URL}")
    payload = json.loads(http_get(CPSC_URL, timeout=120).decode("utf-8", "replace"))
    if not isinstance(payload, list):
        raise RuntimeError("CPSC payload was not a list")
    attached = []
    models_by_make: dict[str, list[tuple[str, str]]] = defaultdict(list)
    for entry in catalog.values():
        models_by_make[entry["make"]].append((entry["model"], entry["modelSlug"]))
    for make, pairs in list(models_by_make.items()):
        uniq = {}
        for model, slug in pairs:
            uniq[slug] = model
        models_by_make[make] = [(model, slug) for slug, model in uniq.items()]

    for rec in payload:
        title = rec.get("Title") or ""
        desc = rec.get("Description") or ""
        products = rec.get("Products") or []
        product_blob = " ".join(
            f"{p.get('Name') or ''} {p.get('Description') or ''} {p.get('Model') or ''} {p.get('Type') or ''}"
            for p in products
            if isinstance(p, dict)
        )
        blob = f"{title} {desc} {product_blob}"
        if not CPSC_TYPE_RE.search(blob):
            continue
        brand = None
        upper = blob.upper()
        title_upper = title.upper()
        for needle, display in CPSC_BRANDS:
            if needle in title_upper:
                brand = display
                break
        if not brand:
            continue
        years = sorted({int(m.group(0)) for m in YEAR_RANGE_RE.finditer(blob) if YEAR_MIN <= int(m.group(0)) <= YEAR_MAX})
        if not years:
            continue
        matched_models = []
        catalog_models = models_by_make.get(brand) or []
        blob_norm = re.sub(r"[^A-Z0-9]+", " ", upper)
        for model, slug in catalog_models:
            token = re.sub(r"[^A-Z0-9]+", " ", model.upper()).strip()
            if len(token) < 3:
                continue
            if re.search(rf"\b{re.escape(token)}\b", blob_norm):
                matched_models.append((model, slug))
        if not matched_models:
            extracted = extract_cpsc_models(brand, blob)
            for model in extracted:
                slug = slugify(model)
                if slug:
                    matched_models.append((model, slug))
        if not matched_models:
            continue
        rid = str(rec.get("RecallNumber") or rec.get("RecallID") or "")
        if not rid:
            continue
        url = rec.get("URL") or ""
        if url and not url.startswith("https://"):
            url = ""
        item = {
            "id": rid,
            "title": clip(clean_summary(title), 220),
            "date": (rec.get("RecallDate") or "")[:10],
            "summary": clip(clean_summary(desc), 700),
            "url": url,
            "vehicles": [],
        }
        linked = False
        for year in years:
            for model, slug in matched_models:
                make_slug = slugify(brand)
                vkey = vehicle_key(year, make_slug, slug)
                entry = catalog.get(vkey)
                if entry is None:
                    # Only create a page when the model already exists for this make
                    # in another year, or CPSC named a concrete Arctic Cat / off-road model.
                    known = any(e["make"] == brand and e["modelSlug"] == slug for e in catalog.values())
                    if not known and brand != "Arctic Cat":
                        continue
                    entry = empty_vehicle(year, brand, display_model(model))
                    catalog[vkey] = entry
                    models_by_make[brand].append((entry["model"], entry["modelSlug"]))
                add_id(entry["cpscIds"], rid)
                ref = {
                    "key": vkey,
                    "year": year,
                    "make": brand,
                    "model": entry["model"],
                    "makeSlug": make_slug,
                    "modelSlug": slug,
                }
                if ref not in item["vehicles"]:
                    item["vehicles"].append(ref)
                linked = True
        if linked:
            item["vehicleCount"] = len(item["vehicles"])
            item["vehicles"] = item["vehicles"][:12]
            attached.append(item)
    log(f"CPSC recalls attached: {len(attached)}")
    return attached


def extract_cpsc_models(brand: str, blob: str) -> list[str]:
    """Pull concrete model tokens for brands with little or no NHTSA catalog."""
    patterns = {
        "Honda": r"\b(TRX\s?\d{2,4}[A-Z]*|SXS\s?\d{2,4}[A-Z]*|RANCHER|FOREMAN|RUBICON|PIONEER|TALON|RECON)\b",
        "Kawasaki": r"\b(KFX\s?\d{2,4}R?|BRUTE FORCE\s?\d{0,4}|PRAIRIE\s?\d{0,4}|MULE\s?\d{0,4}|TERYX\s?\d{0,4})\b",
        "Suzuki": r"\b(KING\s?QUAD\s?\d{0,4}|EIGER|VINSON|OZark|QUADSPORT\s?Z?\d{0,4}|LT-?[A-Z]\d{2,4}[A-Z0-9]*)\b",
        "Polaris": r"\b(SPORTSMAN\s?\d{0,4}|SCRAMBLER\s?\d{0,4}|RANGER\s?\d{0,4}|RZR\s?\d{0,4}|OUTLAW\s?(?:IRS|\d{0,4})|HAWKEYE|TRAIL BOSS|MAGNUM\s?\d{0,4}|XPEDITION\s?\d{0,4})\b",
        "Can-Am": r"\b(OUTLANDER(?:\ MAX)?\s?\d{0,4}|RENEGADE\s?\d{0,4}|COMMANDER|DEFENDER|MAVERICK|DS\s?\d{2,4})\b",
        "Arctic Cat": r"\b(ALTERRA\s?\d{0,4}|WILDCAT|PROWLER|DVX\s?\d{0,4}|TRV\s?\d{0,4}|MUDPRO|TBX\s?\d{0,4}|XC\s?\d{0,4})\b",
        "Yamaha": r"\b(GRIZZLY\s?\d{0,4}|KODIAK\s?\d{0,4}|RAPTOR\s?\d{0,4}|WOLVERINE|VIKING|YFZ\s?\d{0,4}|BEAR TRACKER)\b",
        "CFMoto": r"\b(CFORCE\s?\d{0,4}|UFORCE\s?\d{0,4}|ZFORCE\s?\d{0,4})\b",
        "KTM": r"\b(\d{3,4}\s?(?:SX|XC|EXC|XC-W|ADVENTURE)?)\b",
    }
    found = []
    for match in re.finditer(patterns.get(brand, r"$^"), blob, flags=re.I):
        model = display_model(match.group(0))
        if model and model not in found:
            found.append(model)
    return found[:6]


def write_vertical(
    vertical: str,
    catalog: dict,
    recalls: dict,
    cpsc: list[dict],
    generated_at: str,
    rows_scanned: int,
    bulletins: dict,
    preserve_recalls: bool = False,
    preserve_cpsc: bool = False,
) -> dict:
    bulletin_list = []
    for prog in bulletins.values():
        vehicles = sorted(prog["vehicles"].values(), key=lambda v: (v["make"], v["model"], v["year"]))
        bulletin_list.append(
            {
                "id": prog["id"],
                "tsb": prog["tsb"],
                "campaign": prog["campaign"],
                "type": prog["type"],
                "dateAdded": prog["dateAdded"],
                "communicationDate": prog["communicationDate"],
                "summary": prog["summary"],
                "title": prog["title"],
                "components": sorted(prog["components"])[:8],
                "vehicleCount": len(vehicles),
                "sampleVehicle": vehicles[0] if vehicles else None,
                "pdfUrl": prog.get("pdfUrl") or "",
                "pdfSource": prog.get("pdfSource") or "",
                "pdfDocuments": [
                    {
                        "url": d.get("url"),
                        "fileName": d.get("fileName"),
                        "label": d.get("label") or d.get("summary") or "Official PDF",
                    }
                    for d in (prog.get("pdfDocuments") or [])[:3]
                    if d.get("url")
                ],
            }
        )
    bulletin_list.sort(key=lambda p: (p["dateAdded"], p["id"]), reverse=True)

    if preserve_recalls:
        previous_recalls = read_json(OUT_DIR / vertical / "recalls.json", [])
        recall_list = previous_recalls if isinstance(previous_recalls, list) else []
    else:
        recall_list = []
        for rec in recalls.values():
            recall_list.append(
                {
                    "id": rec["id"],
                    "mfrCampaign": rec["mfrCampaign"],
                    "component": rec["component"],
                    "date": rec["date"],
                    "defect": rec["defect"],
                    "consequence": rec["consequence"],
                    "remedy": rec["remedy"],
                    "notes": rec["notes"],
                    "doNotDrive": rec["doNotDrive"],
                    "parkOutside": rec["parkOutside"],
                    "url": rec["url"],
                    "vehicleCount": len(rec["vehicles"]),
                }
            )
        recall_list.sort(key=lambda r: (r["date"], r["id"]), reverse=True)

    if preserve_cpsc:
        previous_cpsc = read_json(OUT_DIR / vertical / "cpsc.json", [])
        cpsc = previous_cpsc if isinstance(previous_cpsc, list) else []

    vehicles = []
    for entry in catalog.values():
        vehicles.append(
            {
                "year": entry["year"],
                "make": entry["make"],
                "model": entry["model"],
                "makeSlug": entry["makeSlug"],
                "modelSlug": entry["modelSlug"],
                "bulletinCount": len(entry["bulletinIds"]),
                "recallCount": len(entry["recallIds"]),
                "cpscCount": len(entry["cpscIds"]),
                "bulletinIds": entry["bulletinIds"],
                "recallIds": entry["recallIds"],
                "cpscIds": entry["cpscIds"],
            }
        )
    vehicles.sort(key=lambda v: (v["make"], v["model"], v["year"]))

    makes = sorted({v["make"] for v in vehicles})
    years = sorted({v["year"] for v in vehicles}, reverse=True)
    meta = {
        "generatedAt": generated_at,
        "vertical": vertical,
        "source": "NHTSA manufacturer communications and NHTSA recalls",
        "modelYears": [YEAR_MIN, YEAR_MAX],
        "rowsScanned": rows_scanned,
        "bulletinCount": len(bulletin_list),
        "recallCount": len(recall_list),
        "cpscCount": len(cpsc),
        "vehicleCount": len(vehicles),
        "makeCount": len(makes),
        "pdfResolved": sum(1 for p in bulletin_list if p.get("pdfUrl")),
    }

    out = OUT_DIR / vertical
    out.mkdir(parents=True, exist_ok=True)
    write_json(out / "meta.json", meta)
    write_json(out / "bulletins.json", bulletin_list)
    if preserve_recalls and (out / "recalls.json").exists():
        log(f"  kept previously committed {vertical} recalls.json")
    else:
        write_json(out / "recalls.json", recall_list)
    write_json(out / "vehicles.json", vehicles)
    if preserve_cpsc and (out / "cpsc.json").exists():
        log(f"  kept previously committed {vertical} cpsc.json")
    else:
        write_json(out / "cpsc.json", cpsc)
    write_json(PUBLIC_DATA / f"{vertical}-meta.json", meta)

    picker = {"years": years, "makesByYear": {}, "modelsByYearMake": {}}
    makes_by_year: dict[int, set] = defaultdict(set)
    models_by = defaultdict(set)
    for v in vehicles:
        makes_by_year[v["year"]].add(v["make"])
        count = v["bulletinCount"] + v["recallCount"] + v["cpscCount"]
        models_by[f"{v['year']}|{v['makeSlug']}"].add((v["model"], v["modelSlug"], count))
    picker["makesByYear"] = {str(y): sorted(makes_by_year[y]) for y in years}
    picker["modelsByYearMake"] = {
        key: [
            {"model": model, "modelSlug": slug, "programCount": count}
            for model, slug, count in sorted(vals, key=lambda item: item[0])
        ]
        for key, vals in models_by.items()
    }
    write_json(PUBLIC_DATA / f"{vertical}-picker.json", picker)
    log(
        f"{vertical}: {meta['bulletinCount']} bulletins, {meta['recallCount']} recalls, "
        f"{meta['cpscCount']} CPSC, {meta['vehicleCount']} pages, {meta['makeCount']} makes"
    )
    return meta


def build_from_disk(
    zip_paths: list[Path],
    resolve: bool = True,
    force_download: bool = False,
    recall_zip: Path | None | object = ...,
) -> dict:
    if recall_zip is ...:
        recall_zip = download_recalls(force=force_download)
    return build_verticals(zip_paths, recall_zip, resolve=resolve)
