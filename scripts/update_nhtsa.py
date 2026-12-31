#!/usr/bin/env python3
"""Download NHTSA manufacturer communications and build the lookup dataset.

Public sources, no API key:
  https://static.nhtsa.gov/odi/ffdd/tsbs/TSBS_RECEIVED_*.zip
  https://static.nhtsa.gov/odi/ffdd/tsbs/TSBS.txt
  https://static.nhtsa.gov/odi/ffdd/rcl/FLAT_RCL_POST_2010.zip
  https://static.nhtsa.gov/odi/ffdd/cmpl/FLAT_CMPL.zip
  https://api.nhtsa.gov/safetyIssues/byNhtsaId?nhtsaId=...
  https://www.saferproducts.gov/RestWebServices/Recall?format=json

The flat file does not include PDF filenames. Newer documents usually live at
https://static.nhtsa.gov/odi/tsbs/{year}/MC-{NHTSA_ID}-0001.pdf, but older
bulletins use other prefixes and sequence numbers. This script asks NHTSA's
public safety-issue record for the official document URL.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
import zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw"
CACHE_PATH = ROOT / "data" / "cache" / "pdf-urls.json"
OUT_DIR = ROOT / "data" / "generated"
PUBLIC_DATA = ROOT / "public" / "data"

ZIP_BASE = "https://static.nhtsa.gov/odi/ffdd/tsbs"
ZIP_NAMES = [
    "TSBS_RECEIVED_1995-1999.zip",
    "TSBS_RECEIVED_2000-2004.zip",
    "TSBS_RECEIVED_2005-2009.zip",
    "TSBS_RECEIVED_2010-2014.zip",
    "TSBS_RECEIVED_2015-2019.zip",
    "TSBS_RECEIVED_2020-2024.zip",
    "TSBS_RECEIVED_2025-2026.zip",
]
LAYOUT_URL = f"{ZIP_BASE}/TSBS.txt"
SAFETY_ISSUE = "https://api.nhtsa.gov/safetyIssues/byNhtsaId?nhtsaId={nid}"
# Browser-like headers: NHTSA's CDN has returned 403 to sparse client fingerprints
# after long GitHub Actions runs. Keep Accept-Encoding unset so urllib does not
# hand back compressed bytes for zip/json payloads.
DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json,application/zip,application/octet-stream,text/plain,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.nhtsa.gov/",
    "Connection": "keep-alive",
}
RETRY_STATUSES = {403, 408, 425, 429, 500, 502, 503, 504}
MAX_HTTP_ATTEMPTS = 6

YEAR_MIN = 2000
YEAR_MAX = 2027

KEYWORDS = (
    "warranty extension",
    "extended warranty coverage",
    "special coverage",
    "warranty enhancement",
    "customer satisfaction",
)

MAINSTREAM_MAKES = {
    "ACURA": "Acura",
    "ALFA ROMEO": "Alfa Romeo",
    "AUDI": "Audi",
    "BENTLEY": "Bentley",
    "BMW": "BMW",
    "BUICK": "Buick",
    "CADILLAC": "Cadillac",
    "CHEVROLET": "Chevrolet",
    "CHRYSLER": "Chrysler",
    "DODGE": "Dodge",
    "FIAT": "Fiat",
    "FORD": "Ford",
    "GENESIS": "Genesis",
    "GMC": "GMC",
    "HONDA": "Honda",
    "HUMMER": "Hummer",
    "HYUNDAI": "Hyundai",
    "INFINITI": "Infiniti",
    "ISUZU": "Isuzu",
    "JAGUAR": "Jaguar",
    "JEEP": "Jeep",
    "KIA": "Kia",
    "LAND ROVER": "Land Rover",
    "LEXUS": "Lexus",
    "LINCOLN": "Lincoln",
    "LUCID": "Lucid",
    "MASERATI": "Maserati",
    "MAZDA": "Mazda",
    "MERCEDES BENZ": "Mercedes-Benz",
    "MERCEDES-BENZ": "Mercedes-Benz",
    "MERCEDES-MAYBACH": "Mercedes-Maybach",
    "MERCURY": "Mercury",
    "MINI": "MINI",
    "MITSUBISHI": "Mitsubishi",
    "NISSAN": "Nissan",
    "OLDSMOBILE": "Oldsmobile",
    "POLESTAR": "Polestar",
    "PONTIAC": "Pontiac",
    "PORSCHE": "Porsche",
    "RAM": "Ram",
    "RIVIAN": "Rivian",
    "SAAB": "Saab",
    "SATURN": "Saturn",
    "SCION": "Scion",
    "SMART": "Smart",
    "SUBARU": "Subaru",
    "SUZUKI": "Suzuki",
    "TESLA": "Tesla",
    "TOYOTA": "Toyota",
    "VOLKSWAGEN": "Volkswagen",
    "VOLVO": "Volvo",
}

API_MAKE = {
    "Mercedes-Benz": "MERCEDES BENZ",
    "Mercedes-Maybach": "MERCEDES BENZ",
}

MAKE_ALIASES = {
    "CHEVY": "CHEVROLET",
    "VW": "VOLKSWAGEN",
    "MERCEDES": "MERCEDES-BENZ",
    "MERCEDES BENZ": "MERCEDES-BENZ",
    "LANDROVER": "LAND ROVER",
}

EXCLUDE_MODEL_RE = re.compile(
    r"""(?ix)
    \b(
        GL\d+|CBR\d+|CRF\d+|GROM|REBEL|RUCKUS|METROPOLITAN|GOLD\ WING|AFRICA\ TWIN|
        SHADOW|VTX|NC\d{2,}|CB\d{2,}|XR\d+|TRX\d+|FOURTRAX|RANCHER|FOREMAN|
        RUBICON|PIONEER|TALON|MONTESA|PCX|FORZA|ADV\d|SCL\d|
        VT\d|VFR|FURY|STATELINE|INTERSTATE|SABRE|
        BURGMAN|HAYABUSA|GSX|DR-?Z|V-STROM|KINGQUAD|QUADRACER|EIGER|
        OZARK|VINSON|KATANA|BANDIT|BOULEVARD|INTRUDER|
        R\d{3,4}\ ?GS|S\d{3,4}\ ?RR|R\ NINE\ T|
        F-?450|F-?550|F-?600|F-?650|F-?750|F-?53|F-?59|
        (4500|5500|6500)\ ?(HD)?|
        NPR|NQR|NRR|FTR|FVR|REACH|
        LOW\ CAB|CHASSIS\ CAB|STRIPPED\ CHASSIS|
        VNL|VHD|VNR|VAH|CASCADIA|CORONADO
    )[A-Z0-9]*\b
    """
)

CODE_TOKEN_RE = re.compile(r"^(?=.*\d)[A-Z0-9][A-Z0-9.\-/]*$")
SHORT_CODES = {
    "BMW", "GMC", "MINI", "CR-V", "CR-Z", "HR-V", "BR-Z", "GT-R", "CX-3", "CX-5",
    "CX-9", "CX-30", "CX-50", "CX-70", "CX-90", "MX-5", "MX-30", "RAV4", "C-HR",
    "GTI", "GLI", "EV6", "EV9", "MDX", "RDX", "TLX", "ILX", "TSX", "NSX", "RSX",
    "Q50", "Q60", "QX50", "QX60", "QX80", "WRX", "BRZ", "CTS", "ATS", "CT4",
    "CT5", "CT6", "XT4", "XT5", "XT6", "MKZ", "MKC", "MKX", "XC40", "XC60",
    "XC90", "ID.4", "EQS", "EQE", "EQB", "I3", "I4", "IX", "X1", "X3", "X5",
    "X7", "M3", "M4", "M5", "Z4", "A3", "A4", "A5", "A6", "A7", "A8", "Q3",
    "Q5", "Q7", "Q8", "TT", "R8", "S60", "S90", "V60", "V90", "ES", "IS", "GS",
    "LS", "RX", "NX", "GX", "LX", "UX", "RC", "LC", "4RUNNER", "FJ", "TC",
    "XB", "XD", "IQ", "FR-S", "GR86", "BZ4X", "R1T", "R1S", "HHR", "SSR",
    "SRX", "STS", "DTS", "XLR", "ELR", "MKS", "MKT", "G35", "G37", "FX35",
    "EX35", "JX35", "QX70", "QX56", "QX4", "TL", "RL", "RLX", "ZDX", "TSX",
}


def log(msg: str) -> None:
    print(msg, flush=True)


def _retry_delay(attempt: int, retry_after: str | None = None) -> float:
    if retry_after:
        try:
            return min(90.0, max(1.0, float(retry_after)))
        except ValueError:
            pass
    return min(60.0, 1.7 ** attempt)


def http_get(url: str, timeout: int = 60) -> bytes:
    last_exc: Exception | None = None
    for attempt in range(1, MAX_HTTP_ATTEMPTS + 1):
        req = urllib.request.Request(url, headers=DEFAULT_HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as exc:
            last_exc = exc
            retry_after = exc.headers.get("Retry-After") if exc.headers else None
            if exc.code not in RETRY_STATUSES or attempt == MAX_HTTP_ATTEMPTS:
                raise
            delay = _retry_delay(attempt, retry_after)
            log(f"HTTP {exc.code} for {url}; retry {attempt}/{MAX_HTTP_ATTEMPTS} in {delay:.1f}s")
            time.sleep(delay)
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            last_exc = exc
            if attempt == MAX_HTTP_ATTEMPTS:
                raise
            delay = _retry_delay(attempt)
            log(f"{type(exc).__name__} for {url}; retry {attempt}/{MAX_HTTP_ATTEMPTS} in {delay:.1f}s")
            time.sleep(delay)
    raise last_exc or RuntimeError(f"download failed for {url}")


def download_zips(force: bool = False, source_dir: Path | None = None) -> list[Path]:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    paths = []
    for name in ZIP_NAMES:
        dest = RAW_DIR / name
        if source_dir:
            src = source_dir / name
            if src.exists() and (force or not dest.exists() or dest.stat().st_size != src.stat().st_size):
                dest.write_bytes(src.read_bytes())
        if dest.exists() and dest.stat().st_size > 1000 and not force:
            log(f"cached {name} ({dest.stat().st_size:,} bytes)")
            paths.append(dest)
            continue
        url = f"{ZIP_BASE}/{name}"
        log(f"downloading {url}")
        data = http_get(url, timeout=180)
        if len(data) < 1000 or not data.startswith(b"PK"):
            raise RuntimeError(f"{name} download was not a zip ({len(data)} bytes)")
        dest.write_bytes(data)
        log(f"saved {name} ({len(data):,} bytes)")
        paths.append(dest)
    layout = RAW_DIR / "TSBS.txt"
    if force or not layout.exists():
        try:
            layout.write_bytes(http_get(LAYOUT_URL, timeout=60))
        except Exception as exc:
            log(f"layout download skipped: {exc}")
    return paths


def normalize_make_key(raw: str) -> str:
    key = re.sub(r"\s+", " ", (raw or "").strip().upper())
    return MAKE_ALIASES.get(key, key)


def clean_model_raw(raw: str) -> str:
    model = (raw or "").replace("\u00a0", " ")
    model = re.sub(r"\s+", " ", model).strip()
    model = re.sub(r"(?i)^redundant\s+", "", model).strip()
    return model.strip(" -/")


def display_model(raw: str) -> str:
    model = clean_model_raw(raw).upper()
    if not model:
        return model
    parts = []
    for token in model.split(" "):
        bare = token.strip(",")
        if bare in SHORT_CODES or CODE_TOKEN_RE.match(bare) or re.fullmatch(r"[A-Z]{1,3}-[A-Z0-9]+", bare):
            parts.append(bare)
        elif bare in {"HV", "EV", "PHEV", "AWD", "4WD", "2WD", "SD", "HD", "XL", "LT", "SS"}:
            parts.append(bare)
        else:
            parts.append(bare.capitalize())
    return " ".join(parts)


def slugify(value: str) -> str:
    value = value.lower().replace("&", " and ")
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def is_excluded_model(make_key: str, model: str) -> bool:
    upper = model.upper()
    if not upper or upper in {"UNKNOWN", "ALL", "OTHER", "N/A", "NA", "NONE"}:
        return True
    if EXCLUDE_MODEL_RE.search(upper):
        return True
    if make_key == "HONDA" and re.search(r"(?i)\b(GOLD WING|REBEL|GROM|RUCKUS|SHADOW|CBR|CRF|AFRICA)\b", upper):
        return True
    if make_key == "VOLVO" and re.search(r"(?i)\b(VNL|VHD|VNR|VAH|VNX)\b", upper):
        return True
    if make_key == "ISUZU" and re.search(r"(?i)\b(NPR|NQR|NRR|FTR|FVR|REACH)\b", upper):
        return True
    if make_key in {"FORD", "RAM", "CHEVROLET", "GMC"} and re.search(r"(?i)\b(4500|5500|6500|F-650|F-750)\b", upper):
        return True
    return False


def parse_year(raw: str) -> int | None:
    raw = (raw or "").strip()
    if not raw.isdigit():
        return None
    year = int(raw)
    if YEAR_MIN <= year <= YEAR_MAX:
        return year
    return None


def match_program(ctype: str, summary: str) -> list[str]:
    reasons = []
    c = (ctype or "").strip().lower()
    s = (summary or "").lower()
    if "warranty program" in c:
        reasons.append("nhtsa-type")
    for kw in KEYWORDS:
        if kw in s or kw in c:
            reasons.append(kw)
    return reasons


def classify(reasons: list[str], summary: str) -> str:
    blob = " ".join(reasons) + " " + (summary or "").lower()
    if "warranty extension" in blob or "extended warranty" in blob or "warranty enhancement" in blob or "nhtsa-type" in reasons:
        if "special coverage" in blob and "warranty extension" not in blob and "nhtsa-type" not in reasons:
            return "special-coverage"
        return "warranty-extension"
    if "special coverage" in blob:
        return "special-coverage"
    return "customer-satisfaction"


def repair_mojibake(text: str) -> str:
    """Undo UTF-8 text that was decoded as Latin-1 one or more times."""
    for _ in range(3):
        if not any(mark in text for mark in ("Ã", "â", "Â")):
            break
        try:
            repaired = text.encode("latin-1").decode("utf-8")
        except (UnicodeEncodeError, UnicodeDecodeError):
            break
        if repaired == text:
            break
        text = repaired
    return text


def clean_summary(text: str) -> str:
    text = repair_mojibake(text or "")
    text = text.replace("\u00a0", " ").replace("\r", " ")
    for bad, good in (
        ("â", '"'),
        ("â", '"'),
        ("â", "'"),
        ("â", "'"),
        ("â", "-"),
        ("â", "-"),
        ("Â", ""),
    ):
        text = text.replace(bad, good)
    text = text.replace("\u0092", "'").replace("\u0093", '"').replace("\u0094", '"')
    text = text.replace("\u2019", "'").replace("\u201c", '"').replace("\u201d", '"')
    text = text.replace("\u2013", "-").replace("\u2014", "-")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n+", " ", text)
    return text.strip().strip('"')


def make_title(summary: str, tsb: str) -> str:
    text = clean_summary(summary)
    text = re.sub(
        r"(?i)^(service bulletin|dealer message|owner notification letter|dealer letter|region letter|technical service bulletin)\s*[-:]\s*",
        "",
        text,
    )
    sentence = re.split(r"(?<=[.!?])\s+", text, maxsplit=1)[0]
    sentence = sentence.strip(" -")
    boilerplate = (
        "in the interest of customer satisfaction",
        "as part of our dedication",
        "in our continuing efforts",
        "in the interest of providing continued customer satisfaction",
    )
    if sentence.lower().startswith(boilerplate) or len(sentence) < 48:
        sentence = text
    if len(sentence) > 160:
        sentence = sentence[:157].rsplit(" ", 1)[0] + "..."
    if len(sentence) < 24 and tsb:
        return f"{tsb}: {sentence}".strip(": ")
    return sentence or (tsb or "Manufacturer communication")


def format_date(raw: str) -> str:
    raw = (raw or "").strip()
    if re.fullmatch(r"\d{8}", raw):
        return f"{raw[0:4]}-{raw[4:6]}-{raw[6:8]}"
    return ""


def iter_rows(zip_path: Path):
    with zipfile.ZipFile(zip_path) as zf:
        names = [n for n in zf.namelist() if n.lower().endswith(".txt")]
        if not names:
            raise RuntimeError(f"no txt member in {zip_path}")
        with zf.open(names[0]) as fh:
            for raw in fh:
                try:
                    line = raw.decode("utf-8").rstrip("\r\n")
                except UnicodeDecodeError:
                    line = raw.decode("cp1252", "replace").rstrip("\r\n")
                if not line:
                    continue
                parts = line.split("\t")
                if len(parts) < 14:
                    continue
                if len(parts) > 14:
                    parts = parts[:13] + [" ".join(parts[13:])]
                yield parts


def load_pdf_cache() -> dict:
    if CACHE_PATH.exists():
        try:
            return json.loads(CACHE_PATH.read_text())
        except json.JSONDecodeError:
            return {}
    return {}


def save_pdf_cache(cache: dict) -> None:
    CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
    CACHE_PATH.write_text(json.dumps(cache, indent=2, sort_keys=True))


def seed_pdf_cache() -> None:
    """Reuse PDF URLs already committed in generated JSON.

    GitHub Actions checkouts do not include data/cache, so without this seed the
    nightly job re-resolves every bulletin PDF before it ever downloads recalls.
    """
    cache = load_pdf_cache()
    sources = [
        OUT_DIR / "programs.json",
        OUT_DIR / "rv" / "bulletins.json",
        OUT_DIR / "powersports" / "bulletins.json",
    ]
    added = 0
    for path in sources:
        if not path.exists():
            continue
        try:
            rows = json.loads(path.read_text())
        except json.JSONDecodeError:
            continue
        if not isinstance(rows, list):
            continue
        for row in rows:
            nid = str(row.get("id") or "")
            url = row.get("pdfUrl") or ""
            if nid and url and nid not in cache:
                cache[nid] = {
                    "url": url,
                    "documents": row.get("pdfDocuments") or [],
                    "source": row.get("pdfSource") or "generated",
                }
                added += 1
    if added:
        save_pdf_cache(cache)
        log(f"seeded PDF cache with {added} existing urls")
    else:
        log(f"PDF cache already had {len(cache)} entries")


def resolve_pdf(nid: str, added: str, comm: str) -> dict:
    url = SAFETY_ISSUE.format(nid=nid)
    last_err = None
    try:
        payload = json.loads(http_get(url, timeout=30).decode("utf-8", "replace"))
        results = payload.get("results") or []
        docs = []
        if results:
            comms = results[0].get("manufacturerCommunications") or []
            if comms:
                docs = comms[0].get("associatedDocuments") or []
        pdfs = []
        for doc in docs:
            if not isinstance(doc, dict):
                continue
            href = doc.get("url") or ""
            mime = (doc.get("mimeType") or "").lower()
            name = doc.get("fileName") or ""
            if href.startswith("https://static.nhtsa.gov/") and (
                "pdf" in mime or name.lower().endswith(".pdf") or href.lower().endswith(".pdf")
            ):
                pdfs.append(
                    {
                        "url": href,
                        "fileName": name,
                        "summary": doc.get("summary") or "",
                    }
                )
        if pdfs:
            pdfs.sort(key=lambda d: (0 if str(d["fileName"]).upper().startswith("MC-") else 1, d["fileName"]))
            return {"url": pdfs[0]["url"], "documents": pdfs, "source": "nhtsa-api"}
        return {"url": "", "documents": [], "source": "nhtsa-api-empty"}
    except Exception as exc:
        last_err = str(exc)
    year = (comm or added or "")[:4]
    fallback = ""
    if year.isdigit():
        fallback = f"https://static.nhtsa.gov/odi/tsbs/{year}/MC-{nid}-0001.pdf"
    return {"url": fallback, "documents": [], "source": "fallback", "error": last_err}


def resolve_pdfs(programs: list[dict], workers: int = 8) -> None:
    seed_pdf_cache()
    cache = load_pdf_cache()
    pending = [p for p in programs if p["id"] not in cache or not cache[p["id"]].get("url")]
    log(f"resolving PDF urls: {len(programs) - len(pending)} cached, {len(pending)} to fetch")
    done = 0
    if pending:
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futures = {
                pool.submit(resolve_pdf, p["id"], p["dateAdded"], p["communicationDate"]): p["id"]
                for p in pending
            }
            for fut in as_completed(futures):
                nid = futures[fut]
                cache[nid] = fut.result()
                done += 1
                if done % 100 == 0 or done == len(pending):
                    log(f"  pdf {done}/{len(pending)}")
                    save_pdf_cache(cache)
        save_pdf_cache(cache)
    missing = 0
    for prog in programs:
        info = cache.get(prog["id"]) or {}
        prog["pdfUrl"] = info.get("url") or ""
        prog["pdfSource"] = info.get("source") or ""
        extra = info.get("documents") or []
        prog["pdfDocuments"] = [
            {
                "url": d.get("url"),
                "fileName": d.get("fileName"),
                "label": d.get("label") or d.get("summary") or "Official PDF",
            }
            for d in extra
            if d.get("url")
        ]
        if not prog["pdfUrl"]:
            missing += 1
    log(f"programs without a resolved PDF: {missing}")


def pick_featured(programs: list[dict], vehicles: dict) -> list[dict]:
    """Choose real, recognizable programs that exist in the parsed file."""
    wanted = [
        ("Hyundai engine coverage", lambda p: "HYUNDAI" in p["makeKeys"] and re.search(r"engine repair or replacement|certain engines for repairs", p["summary"], re.I)),
        ("Kia engine coverage", lambda p: "KIA" in p["makeKeys"] and re.search(r"engine sub assembly|short block|engine assembly", p["summary"], re.I)),
        ("Honda A/C condenser", lambda p: "HONDA" in p["makeKeys"] and re.search(r"condenser", p["summary"], re.I) and re.search(r"warranty", p["summary"], re.I) and any(v["model"] in {"Civic", "Accord", "CR-V"} for v in p["vehicles"])),
        ("Ford diesel SCR coverage", lambda p: "FORD" in p["makeKeys"] and re.search(r"selective catalyst|\bSCR\b|nox sensor", p["summary"], re.I)),
        ("Toyota warranty enhancement", lambda p: "TOYOTA" in p["makeKeys"] and re.search(r"warranty enhancement", p["summary"], re.I)),
        ("GM special coverage", lambda p: bool(set(p["makeKeys"]) & {"CHEVROLET", "GMC", "BUICK", "CADILLAC"}) and re.search(r"special coverage", p["summary"], re.I) and p["vehicleCount"] >= 2),
        ("Subaru extended coverage", lambda p: "SUBARU" in p["makeKeys"] and re.search(r"extend(?:ed|ing)? the (?:original |basic |new car )?(?:powertrain |limited )?warranty|warranty extension", p["summary"], re.I)),
        ("Recently filed extension", lambda p: p["type"].lower().startswith("warranty program") and p["category"] == "warranty-extension"),
    ]
    featured = []
    used = set()
    ranked = sorted(programs, key=lambda p: p["dateAdded"], reverse=True)
    for label, pred in wanted:
        for prog in ranked:
            if prog["id"] in used or not pred(prog):
                continue
            vehicle = next((v for v in prog["vehicles"] if v["key"] in vehicles), None)
            if not vehicle:
                continue
            used.add(prog["id"])
            featured.append(
                {
                    "label": label,
                    "id": prog["id"],
                    "title": prog["title"],
                    "year": vehicle["year"],
                    "make": vehicle["make"],
                    "model": vehicle["model"],
                    "makeSlug": vehicle["makeSlug"],
                    "modelSlug": vehicle["modelSlug"],
                    "href": f"/vehicle/{vehicle['year']}/{vehicle['makeSlug']}/{vehicle['modelSlug']}",
                    "dateAdded": prog["dateAdded"],
                    "category": prog["category"],
                }
            )
            break
    return featured


def build(zip_paths: list[Path], resolve: bool = True) -> dict:
    programs: dict[str, dict] = {}
    catalog: dict[str, dict] = {}
    rows = 0
    matched_rows = 0

    for zip_path in zip_paths:
        log(f"parsing {zip_path.name}")
        for parts in iter_rows(zip_path):
            rows += 1
            nid, _repl, added, tsb, comm_date, campaign, ctype, make, model, year, comps, mfr_sys, mfr_sub, summary = parts[:14]
            make_key = normalize_make_key(make)
            display_make = MAINSTREAM_MAKES.get(make_key)
            if not display_make:
                continue
            model_clean = clean_model_raw(model)
            if is_excluded_model(make_key, model_clean):
                continue
            year_n = parse_year(year)
            if year_n is None:
                continue

            make_slug = slugify(display_make)
            model_disp = display_model(model_clean)
            model_slug = slugify(model_disp)
            if not model_slug:
                continue
            vkey = f"{year_n}|{make_slug}|{model_slug}"
            entry = catalog.get(vkey)
            if entry is None:
                entry = {
                    "key": vkey,
                    "year": year_n,
                    "make": display_make,
                    "model": model_disp,
                    "makeSlug": make_slug,
                    "modelSlug": model_slug,
                    "apiMake": API_MAKE.get(display_make, display_make.upper()),
                    "apiModel": model_clean.upper(),
                    "programIds": [],
                }
                catalog[vkey] = entry
            if len(model_clean) < len(entry["apiModel"]):
                entry["apiModel"] = model_clean.upper()

            reasons = match_program(ctype, summary)
            if not reasons:
                continue
            matched_rows += 1
            prog = programs.get(nid)
            if prog is None:
                summary_clean = clean_summary(summary)
                prog = {
                    "id": nid,
                    "tsb": (tsb or "").strip(),
                    "campaign": (campaign or "").strip(),
                    "type": (ctype or "").strip(),
                    "dateAdded": format_date(added),
                    "communicationDate": format_date(comm_date),
                    "summary": summary_clean,
                    "title": make_title(summary_clean, (tsb or "").strip()),
                    "reasons": reasons,
                    "category": classify(reasons, summary_clean),
                    "components": set(),
                    "mfrSystems": set(),
                    "vehicles": {},
                    "makeKeys": set(),
                }
                programs[nid] = prog
            if comps:
                for piece in comps.split(","):
                    piece = piece.strip()
                    if piece:
                        prog["components"].add(piece)
            if mfr_sys and mfr_sys.strip():
                prog["mfrSystems"].add(mfr_sys.strip())
            prog["vehicles"][vkey] = {
                "key": vkey,
                "year": year_n,
                "make": display_make,
                "model": model_disp,
                "makeSlug": make_slug,
                "modelSlug": model_slug,
            }
            prog["makeKeys"].add(make_key)
            if nid not in entry["programIds"]:
                entry["programIds"].append(nid)

    log(f"rows scanned {rows:,}; mainstream catalog {len(catalog):,}; matched docs {len(programs):,} ({matched_rows:,} rows)")

    program_list = []
    for prog in programs.values():
        vehicles = sorted(prog["vehicles"].values(), key=lambda v: (v["make"], v["model"], v["year"]))
        program_list.append(
            {
                "id": prog["id"],
                "tsb": prog["tsb"],
                "campaign": prog["campaign"],
                "type": prog["type"],
                "dateAdded": prog["dateAdded"],
                "communicationDate": prog["communicationDate"],
                "summary": prog["summary"],
                "title": prog["title"],
                "reasons": prog["reasons"],
                "category": prog["category"],
                "components": sorted(prog["components"]),
                "mfrSystems": sorted(prog["mfrSystems"]),
                "vehicles": vehicles,
                "makeKeys": sorted(prog["makeKeys"]),
                "vehicleCount": len(vehicles),
            }
        )
    program_list.sort(key=lambda p: (p["dateAdded"], p["id"]), reverse=True)

    if resolve:
        resolve_pdfs(program_list)

    for prog in program_list:
        prog.pop("makeKeys", None)

    vehicles = []
    for entry in catalog.values():
        vehicles.append(
            {
                "year": entry["year"],
                "make": entry["make"],
                "model": entry["model"],
                "makeSlug": entry["makeSlug"],
                "modelSlug": entry["modelSlug"],
                "apiMake": entry["apiMake"],
                "apiModel": entry["apiModel"],
                "programCount": len(entry["programIds"]),
                "programIds": entry["programIds"],
            }
        )
    vehicles.sort(key=lambda v: (v["make"], v["model"], v["year"]))

    for prog in program_list:
        prog["makeKeys"] = sorted({v["make"].upper() for v in prog["vehicles"]})

    featured = pick_featured(program_list, catalog)
    for prog in program_list:
        prog.pop("makeKeys", None)

    years = sorted({v["year"] for v in vehicles}, reverse=True)
    makes = sorted({v["make"] for v in vehicles})
    covered = sum(1 for v in vehicles if v["programCount"])
    meta = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "NHTSA manufacturer communications (TSBS flat files)",
        "layout": LAYOUT_URL,
        "zips": [f"{ZIP_BASE}/{name}" for name in ZIP_NAMES],
        "modelYears": [YEAR_MIN, YEAR_MAX],
        "rowsScanned": rows,
        "programCount": len(program_list),
        "vehicleCount": len(vehicles),
        "coveredVehicleCount": covered,
        "makeCount": len(makes),
        "pdfResolved": sum(1 for p in program_list if p.get("pdfUrl")),
        "filters": {
            "nhtsaType": "Warranty Program/Extension",
            "keywords": list(KEYWORDS),
        },
    }

    search_index = []
    for prog in program_list:
        makes_s = sorted({v["make"] for v in prog["vehicles"]})
        models_s = sorted({v["model"] for v in prog["vehicles"]})
        years_s = sorted({v["year"] for v in prog["vehicles"]})
        search_index.append(
            {
                "id": prog["id"],
                "title": prog["title"],
                "category": prog["category"],
                "dateAdded": prog["dateAdded"],
                "makes": makes_s,
                "models": models_s[:12],
                "years": [years_s[0], years_s[-1]] if years_s else [],
                "text": " ".join(
                    [
                        prog["title"],
                        prog["tsb"],
                        prog["id"],
                        " ".join(makes_s),
                        " ".join(models_s),
                        " ".join(prog["components"]),
                        prog["summary"][:400],
                    ]
                ).lower(),
            }
        )

    def is_consumer_program(prog: dict) -> bool:
        summary = prog["summary"].lower()
        consumer = any(
            phrase in summary
            for phrase in ("warranty", "special coverage", "customer satisfaction", "customer support")
        )
        emissions_only = "emissions recall" in summary and "warranty" not in summary
        return consumer and not emissions_only

    preferred = [p for p in program_list if is_consumer_program(p)]
    fallback = [p for p in program_list if not is_consumer_program(p)]
    recent_source = preferred + fallback
    recent = [
        {
            "id": p["id"],
            "title": p["title"],
            "category": p["category"],
            "dateAdded": p["dateAdded"],
            "type": p["type"],
            "pdfUrl": p.get("pdfUrl") or "",
            "vehicles": p["vehicles"][:6],
            "vehicleCount": p["vehicleCount"],
        }
        for p in recent_source[:80]
    ]

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    write_json(OUT_DIR / "meta.json", meta)
    write_json(OUT_DIR / "programs.json", program_list)
    write_json(OUT_DIR / "vehicles.json", vehicles)
    write_json(OUT_DIR / "featured.json", featured)
    write_json(OUT_DIR / "recent.json", recent)
    write_json(PUBLIC_DATA / "search-index.json", search_index)
    write_json(PUBLIC_DATA / "meta.json", meta)

    picker = {"years": years, "makesByYear": {}, "modelsByYearMake": {}}
    makes_by_year: dict[int, set] = defaultdict(set)
    models_by = defaultdict(set)
    for v in vehicles:
        makes_by_year[v["year"]].add(v["make"])
        models_by[f"{v['year']}|{v['makeSlug']}"].add((v["model"], v["modelSlug"], v["programCount"]))
    picker["makesByYear"] = {str(y): sorted(makes_by_year[y]) for y in years}
    picker["modelsByYearMake"] = {
        key: [
            {"model": model, "modelSlug": slug, "programCount": count}
            for model, slug, count in sorted(vals, key=lambda item: item[0])
        ]
        for key, vals in models_by.items()
    }
    write_json(PUBLIC_DATA / "picker.json", picker)

    log(
        f"wrote {len(program_list)} programs, {len(vehicles)} vehicles, "
        f"{covered} with at least one program, {meta['pdfResolved']} PDFs"
    )
    return meta


def write_json(path: Path, payload) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")))
    log(f"  {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes)")


def _read_json(path: Path, default):
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text())
    except json.JSONDecodeError:
        return default


def attach_car_recalls(recall_zip: Path | None) -> None:
    """Attach NHTSA safety recalls to existing passenger-car vehicle pages.

    Recalls are matched to the current car catalog by year, make, and model.
    RV and powersports rows stay in those verticals. If the recalls zip is
    unavailable, the last committed car recall files are kept.
    """
    vehicles_path = OUT_DIR / "vehicles.json"
    recalls_path = OUT_DIR / "car-recalls.json"
    meta_path = OUT_DIR / "meta.json"
    vehicles = _read_json(vehicles_path, [])
    if not isinstance(vehicles, list) or not vehicles:
        log("WARNING: no car vehicles to attach recalls to")
        return

    index = {
        f"{row['year']}|{row['makeSlug']}|{row['modelSlug']}": row
        for row in vehicles
        if isinstance(row, dict)
    }
    for row in vehicles:
        row["recallIds"] = []
        row["recallCount"] = 0

    if recall_zip is None:
        previous_recalls = _read_json(recalls_path, [])
        previous_vehicles = _read_json(vehicles_path, [])
        log("WARNING: recalls feed unavailable; keeping previously committed car recalls")
        if isinstance(previous_vehicles, list):
            restored = 0
            for old in previous_vehicles:
                if not isinstance(old, dict):
                    continue
                key = f"{old.get('year')}|{old.get('makeSlug')}|{old.get('modelSlug')}"
                current = index.get(key)
                ids = old.get("recallIds") or []
                if current is None or not ids:
                    continue
                current["recallIds"] = list(ids)
                current["recallCount"] = len(current["recallIds"])
                restored += 1
            log(f"preserved recalls on {restored} car vehicles")
        if isinstance(previous_recalls, list):
            write_json(recalls_path, previous_recalls)
        write_json(vehicles_path, vehicles)
        meta = _read_json(meta_path, {})
        if isinstance(meta, dict):
            meta["recallCount"] = len(previous_recalls) if isinstance(previous_recalls, list) else 0
            meta["source"] = "NHTSA manufacturer communications (TSBS flat files) and NHTSA recalls"
            write_json(meta_path, meta)
            write_json(PUBLIC_DATA / "meta.json", meta)
        return

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from nhtsa_verticals import classify_row, iter_recall_rows

    recalls: dict[str, dict] = {}
    matched_rows = 0
    for parts in iter_recall_rows(recall_zip):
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
        if classify_row(make, model):
            continue
        make_key = normalize_make_key(make)
        display_make = MAINSTREAM_MAKES.get(make_key)
        if not display_make:
            continue
        model_clean = clean_model_raw(model)
        if is_excluded_model(make_key, model_clean):
            continue
        year_n = parse_year(year)
        if year_n is None or not camp:
            continue
        make_slug = slugify(display_make)
        model_slug = slugify(display_model(model_clean))
        if not model_slug:
            continue
        key = f"{year_n}|{make_slug}|{model_slug}"
        vehicle = index.get(key)
        if vehicle is None:
            continue
        matched_rows += 1
        if camp not in vehicle["recallIds"]:
            vehicle["recallIds"].append(camp)
        rec = recalls.get(camp)
        if rec is None:
            rec = {
                "id": camp,
                "mfrCampaign": mfr_camp,
                "component": component,
                "date": report_date,
                "defect": defect[:700],
                "consequence": consequence[:400],
                "remedy": remedy[:500],
                "notes": notes[:280],
                "doNotDrive": do_not_drive.upper() == "YES",
                "parkOutside": park_outside.upper() == "YES",
                "url": f"https://www.nhtsa.gov/recalls?nhtsaId={camp}",
                "vehicleCount": 0,
            }
            recalls[camp] = rec
        rec["vehicleCount"] += 1

    for row in vehicles:
        row["recallCount"] = len(row.get("recallIds") or [])

    recall_list = sorted(recalls.values(), key=lambda item: (item["date"], item["id"]), reverse=True)
    write_json(recalls_path, recall_list)
    write_json(vehicles_path, vehicles)

    meta = _read_json(meta_path, {})
    if isinstance(meta, dict):
        meta["recallCount"] = len(recall_list)
        meta["source"] = "NHTSA manufacturer communications (TSBS flat files) and NHTSA recalls"
        write_json(meta_path, meta)
        write_json(PUBLIC_DATA / "meta.json", meta)
    log(f"attached {len(recall_list)} car recalls across {matched_rows} vehicle rows")


COMPLAINT_ZIP = "FLAT_CMPL.zip"
COMPLAINT_URL = "https://static.nhtsa.gov/odi/ffdd/cmpl/FLAT_CMPL.zip"


def download_complaints(force: bool = False) -> Path | None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    dest = RAW_DIR / COMPLAINT_ZIP
    if dest.exists() and dest.stat().st_size > 1000 and not force:
        log(f"cached {COMPLAINT_ZIP} ({dest.stat().st_size:,} bytes)")
        return dest
    log(f"downloading {COMPLAINT_URL}")
    try:
        data = http_get(COMPLAINT_URL, timeout=300)
        if len(data) < 1000 or not data.startswith(b"PK"):
            raise RuntimeError(f"{COMPLAINT_ZIP} download was not a zip ({len(data)} bytes)")
        dest.write_bytes(data)
        log(f"saved {COMPLAINT_ZIP} ({dest.stat().st_size:,} bytes)")
        return dest
    except Exception as exc:
        log(f"WARNING: complaints zip download failed after retries: {exc}")
        if dest.exists() and dest.stat().st_size > 1000:
            log(f"WARNING: using previously downloaded {COMPLAINT_ZIP}")
            return dest
        log("WARNING: preserving previously committed complaint counts")
        return None


def attach_car_complaints(complaint_zip: Path | None) -> None:
    """Store NHTSA complaint counts on passenger-car vehicle pages.

    Counts come from the public FLAT_CMPL file and are matched by year, make,
    and model. The site then renders those counts in HTML with no live API call.
    """
    vehicles_path = OUT_DIR / "vehicles.json"
    meta_path = OUT_DIR / "meta.json"
    vehicles = _read_json(vehicles_path, [])
    if not isinstance(vehicles, list) or not vehicles:
        log("WARNING: no car vehicles to attach complaints to")
        return

    complaints_path = OUT_DIR / "car-complaints.json"
    if complaint_zip is None:
        previous = _read_json(complaints_path, {})
        log("WARNING: complaints feed unavailable; keeping previously committed complaint counts")
        if isinstance(previous, dict) and previous:
            restored = 0
            for row in vehicles:
                key = f"{row.get('year')}|{row.get('makeSlug')}|{row.get('modelSlug')}"
                saved = previous.get(key) or {}
                row["complaintCount"] = int(saved.get("complaintCount") or 0)
                row["complaintComponents"] = list(saved.get("complaintComponents") or [])
                restored += 1
            write_json(vehicles_path, vehicles)
            log(f"preserved complaint counts on {restored} car vehicles")
        return

    index = {
        f"{row['year']}|{row['makeSlug']}|{row['modelSlug']}": row
        for row in vehicles
        if isinstance(row, dict)
    }
    seen: dict[str, set[str]] = {key: set() for key in index}
    components: dict[str, dict[str, int]] = {key: {} for key in index}

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from nhtsa_verticals import classify_row

    matched_rows = 0
    with zipfile.ZipFile(complaint_zip) as zf:
        names = [name for name in zf.namelist() if name.lower().endswith(".txt")]
        if not names:
            raise RuntimeError(f"no txt member in {complaint_zip}")
        with zf.open(names[0]) as fh:
            for raw in fh:
                try:
                    line = raw.decode("utf-8").rstrip("\r\n")
                except UnicodeDecodeError:
                    line = raw.decode("latin-1").rstrip("\r\n")
                if not line:
                    continue
                parts = line.split("\t")
                if len(parts) < 12:
                    continue
                prod_type = (parts[45] if len(parts) > 45 else "V").strip().upper()
                if prod_type and prod_type != "V":
                    continue
                make = parts[3]
                model = parts[4]
                year = parts[5]
                if classify_row(make, model):
                    continue
                make_key = normalize_make_key(make)
                display_make = MAINSTREAM_MAKES.get(make_key)
                if not display_make:
                    continue
                model_clean = clean_model_raw(model)
                if is_excluded_model(make_key, model_clean):
                    continue
                year_n = parse_year(year)
                if year_n is None:
                    continue
                key = f"{year_n}|{slugify(display_make)}|{slugify(display_model(model_clean))}"
                if key not in index:
                    continue
                odino = (parts[1] or parts[0] or "").strip()
                if not odino or odino in seen[key]:
                    continue
                seen[key].add(odino)
                matched_rows += 1
                component = (parts[11] or "").strip()
                if component:
                    components[key][component] = components[key].get(component, 0) + 1

    total = 0
    for key, row in index.items():
        count = len(seen[key])
        row["complaintCount"] = count
        top = sorted(components[key].items(), key=lambda item: (-item[1], item[0]))[:3]
        row["complaintComponents"] = [name for name, _count in top]
        total += count

    write_json(vehicles_path, vehicles)
    write_json(
        complaints_path,
        {
            f"{row['year']}|{row['makeSlug']}|{row['modelSlug']}": {
                "complaintCount": row.get("complaintCount") or 0,
                "complaintComponents": row.get("complaintComponents") or [],
            }
            for row in vehicles
        },
    )
    meta = _read_json(meta_path, {})
    if isinstance(meta, dict):
        meta["complaintCount"] = total
        source = meta.get("source") or ""
        if "complaints" not in source.lower():
            meta["source"] = (source + " and NHTSA complaints").strip()
        write_json(meta_path, meta)
        write_json(PUBLIC_DATA / "meta.json", meta)
    log(f"attached complaint counts for {sum(1 for row in vehicles if row.get('complaintCount'))} vehicles ({total:,} unique complaints)")


def verify_pdfs(programs_path: Path, sample: int = 4) -> None:
    programs = json.loads(programs_path.read_text())
    checked = 0
    for prog in programs:
        url = prog.get("pdfUrl") or ""
        if not url:
            continue
        try:
            req = urllib.request.Request(url, headers=DEFAULT_HEADERS)
            with urllib.request.urlopen(req, timeout=30) as resp:
                head = resp.read(5)
                ok = resp.status == 200 and head.startswith(b"%PDF")
            log(f"PDF {'OK' if ok else 'BAD'} {prog['id']} {url}")
        except Exception as exc:
            log(f"PDF FAIL {prog['id']} {url} ({exc})")
            ok = False
        checked += 1
        if checked >= sample:
            break
    if checked < 2:
        raise SystemExit("fewer than two PDF links could be checked")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force-download", action="store_true")
    parser.add_argument("--source-dir", type=Path, help="Use already-downloaded zips from this folder")
    parser.add_argument("--skip-pdf", action="store_true", help="Skip NHTSA PDF URL resolution")
    parser.add_argument("--verify-pdfs", action="store_true")
    parser.add_argument("--verticals-only", action="store_true", help="Refresh RV and powersports files only")
    parser.add_argument("--cars-only", action="store_true", help="Refresh passenger-car files only")
    args = parser.parse_args()

    if not args.skip_pdf:
        seed_pdf_cache()

    zips = download_zips(force=args.force_download, source_dir=args.source_dir)

    recall_zip = None
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from nhtsa_verticals import download_recalls

    # Fetch the bulk recalls zip before thousands of PDF API lookups so a
    # later CDN throttle cannot discard an otherwise successful refresh.
    recall_zip = download_recalls(force=args.force_download)
    complaint_zip = None
    if not args.verticals_only:
        complaint_zip = download_complaints(force=args.force_download)

    if not args.verticals_only:
        meta = build(zips, resolve=not args.skip_pdf)
        attach_car_recalls(recall_zip)
        attach_car_complaints(complaint_zip)
        if args.verify_pdfs:
            verify_pdfs(OUT_DIR / "programs.json")
        log(json.dumps({k: meta[k] for k in ("programCount", "vehicleCount", "coveredVehicleCount", "pdfResolved", "generatedAt")}))
    if not args.cars_only:
        from nhtsa_verticals import build_from_disk

        vertical_meta = build_from_disk(
            zips,
            resolve=not args.skip_pdf,
            force_download=args.force_download,
            recall_zip=recall_zip,
        )
        log(json.dumps(vertical_meta))
    return 0


if __name__ == "__main__":
    sys.exit(main())
