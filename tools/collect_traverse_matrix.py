#!/usr/bin/env python3
"""Collect complete v0.23 CSV pairs without confusing archived controls and new simulations.

Usage: python3 tools/collect_traverse_matrix.py ../check23 [--require-full]
Input: <directory>/{on,off}/<case>.csv, produced by traverse_plan_compare.js.
The four primary OFF and ON runs must all be fresh. Other OFF rows are preserved
v0.22 mobility-enabled measurements, mapped by header; their new audit fields are blank.
A primary-only CSV is safe to publish while the other 15 ON runs are still pending.
"""
import argparse
import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {
    "terrain": ["flat", "ridge", "ripples", "cross"],
    "stress": ["ridge-noise", "ridge-friction", "ridge-impact", "ridge-height"],
    "exploratory": ["ridge-22", "ridge-25", "cross-18", "ripples-18", "ridge-30", "cross-24"],
    "ripple": ["ripples-25"],
    "fault": ["ridge-25-rear-left", "ridge-30-rear-left"],
    "front": ["ripples-25-front-1", "ripples-25-front-2"],
}
PRIMARY = ["ridge-25", "ridge-30", "ridge-25-rear-left", "ridge-30-rear-left"]
AUDIT = """traverse_applicable traverse_status traverse_safe_full traverse_crest_x_mm
traverse_exit_x_mm traverse_all_crest_s traverse_confirmed_exit_s traverse_hold_sec
traverse_body_last_x_mm traverse_remaining_rear_mm traverse_remaining_exit_mm
traverse_rear_crest traverse_exit_feet traverse_adjusted_plans traverse_active_decisions
traverse_max_front_retraction_mm traverse_max_rear_protraction_mm traverse_com_max_mm
traverse_com_max_rate_mm_s traverse_com_active_sec""".split()
COM = set(AUDIT[-3:])
FRESH, HISTORICAL = "fresh-v0.23", "historical-v0.22"


def read_rows(path):
    if not path.exists() or path.stat().st_size == 0:
        return [], []
    with path.open(newline="", encoding="utf-8") as stream:
        reader = csv.DictReader(stream)
        header = reader.fieldnames or []
        if len(set(header)) != len(header):
            raise ValueError(f"{path}: duplicate columns")
        rows = list(reader)
    if any(None in row or None in row.values() for row in rows):
        raise ValueError(f"{path}: malformed CSV row")
    return header, rows


def fresh_row(path, name, mode, header):
    if not path.exists():
        return None
    # A producer emits its header first, then a complete data line.
    # Never interpret a partial write as a completed simulation.
    payload = path.read_bytes()
    if not payload.endswith(b"\n") or payload.count(b"\n") < 2:
        return None
    fields, rows = read_rows(path)
    required = set(header) - {"evidence_source"} - (COM if mode == "0" else set())
    if not required.issubset(fields) or set(fields) - set(header):
        raise ValueError(f"{path}: unexpected header")
    if len(rows) != 1:
        raise ValueError(f"{path}: expected one simulation row")
    row = rows[0]
    if row["case"] != name or row["traverse_plan_enabled"] != mode or row["cycles"] != "30":
        raise ValueError(f"{path}: unexpected case, mode or horizon")
    if not row["status"]:
        raise ValueError(f"{path}: missing completion status")
    return {**row, "evidence_source": FRESH}


def write_pairs(path, header, cases, pairs):
    # A generated fixture appears only once every required pair is available.
    temp = path.with_suffix(".csv.tmp")
    with temp.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=header, lineterminator="\n")
        writer.writeheader()
        for name in cases:
            writer.writerows(pairs[name])
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Directory with on/ and off/ result files")
    parser.add_argument("--require-full", action="store_true", help="Fail unless all 19 fresh ON cases exist")
    parser.add_argument("--primary-only", action="store_true", help="Collect only the four fresh OFF/ON pairs")
    args = parser.parse_args()
    if args.primary_only and args.require_full:
        parser.error("--primary-only and --require-full are incompatible")
    examples = ROOT / "examples"
    archived = {}
    old_header = None
    for group, names in GROUPS.items():
        fields, rows = read_rows(examples / f"mobility-plan-{group}.csv")
        if old_header is None:
            old_header = fields
        if fields != old_header:
            raise ValueError("v0.22 fixture header mismatch")
        active = [row for row in rows if row["mobility_plan_enabled"] == "1"]
        if sorted(row["case"] for row in active) != sorted(names):
            raise ValueError(f"v0.22 {group}: unexpected cases")
        for row in active:
            name = row["case"]
            archived[name] = {key: value for key, value in row.items()
                              if key != "mobility_plan_enabled"}
    base = ["traverse_plan_enabled" if key == "mobility_plan_enabled" else key
            for key in old_header if key != "status"]
    header = base + AUDIT + ["status", "evidence_source"]
    pairs, waiting = {}, []
    target = PRIMARY if args.primary_only else list(archived)
    for name in target:
        on = fresh_row(args.directory / "on" / (name + ".csv"), name, "1", header)
        if name in PRIMARY:
            off = fresh_row(args.directory / "off" / (name + ".csv"), name, "0", header)
            if off is not None:
                for key, value in archived[name].items():
                    if off[key] != value:
                        raise ValueError(f"{name}: fresh OFF deviates from v0.22 {key}: {off[key]} != {value}")
        else:
            off = {**archived[name], "traverse_plan_enabled": "0", "evidence_source": HISTORICAL}
        if on is None or off is None:
            waiting.append(name)
        else:
            pairs[name] = (off, on)
    if all(name in pairs for name in PRIMARY):
        write_pairs(examples / "traverse-plan-primary.csv", header, PRIMARY, pairs)
        print("Collected 4 fresh primary OFF/ON pairs.")
    else:
        print("Primary matrix incomplete; missing:", ", ".join(name for name in PRIMARY if name not in pairs))
        return 1
    if not args.primary_only:
        if waiting:
            print("Fresh ON regression pending:", ", ".join(waiting))
            print("Full grouped fixtures were NOT generated; primary evidence only.")
            return 1 if args.require_full else 0
        for group, names in GROUPS.items():
            write_pairs(examples / f"traverse-plan-{group}.csv", header, names, pairs)
        print("Collected all 19 fresh ON cases, 4 fresh OFF cases, and 15 archived v0.22 OFF controls.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
