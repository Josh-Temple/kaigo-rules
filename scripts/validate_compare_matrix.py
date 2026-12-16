#!/usr/bin/env python3
"""Fail-closed validator for canonical comparison matrix artifacts.

Validates:
1. All evidence_node_ids exist in canonical corpora and source_hashes match exactly.
2. No unlawful verification status promotion (HUMAN_VERIFIED when human_verified_layers == 0,
   CURRENTNESS_VERIFIED when currentness != PASS, MACHINE_VERIFIED when item_body != PASS).
3. Zero leakage of quarantined 522 mesh-* handbook entries (IDs or distinctive text lines).
4. Zero cells with uncertain wording (未確認 / 原典で確認 / 原典確認) promoted to
   MACHINE_VERIFIED, CURRENTNESS_VERIFIED, or HUMAN_VERIFIED.
5. Structural completeness across dimensions, presets, 17x11 cells, and 39 index summaries.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_compare_matrix import (
    REQUIRED_CELL_ATTRIBUTES,
    UNCERTAIN_WORDING_TOKENS,
    VALID_DISPLAY_STATES,
    _load_coverage_map,
    is_quarantined_handbook_requirement,
    load_canonical_node_index,
)

ROOT = SCRIPT_DIR.parent


def _load_quarantined_signatures(root: Path) -> tuple[set[str], set[str]]:
    """Mirror scripts/prepare_handbook_publication_boundary.py quarantined inventory & distinctive lines."""
    hc_path = root / "data/handbook-content.json"
    hc = json.loads(hc_path.read_text(encoding="utf-8"))
    q_ids: set[str] = set()
    distinctive_lines: set[str] = set()
    for _sid, svc in (hc.get("services") or {}).items():
        for _ch_id, ch in (svc.get("chapters") or {}).items():
            for field in ("role_sections", "rule_sections"):
                for sec in ch.get(field) or []:
                    for req in sec.get("requirements") or []:
                        if not isinstance(req, dict):
                            continue
                        if is_quarantined_handbook_requirement(req):
                            rid = str(req.get("id", ""))
                            desc = str(req.get("description", ""))
                            if rid:
                                q_ids.add(rid)
                            for line in desc.splitlines():
                                cleaned = re.sub(r"^【Research Mesh隔離候補・法令適合未審査】", "", line.strip())
                                cleaned = re.sub(r"^Research Meshの隔離候補：\s*", "", cleaned).strip()
                                if len(cleaned) >= 35:
                                    distinctive_lines.add(cleaned)
    return q_ids, distinctive_lines


def _check_evidence_and_hashes(
    *,
    label: str,
    evidence_node_ids: list[str],
    source_hashes: dict[str, str],
    node_index: dict[str, dict[str, Any]],
    errors: list[str],
) -> None:
    if not isinstance(evidence_node_ids, list):
        errors.append(f"{label}: evidence_node_ids must be a list")
        return
    if not isinstance(source_hashes, dict):
        errors.append(f"{label}: source_hashes must be a dict")
        return

    id_set = set(evidence_node_ids)
    hash_key_set = set(source_hashes.keys())
    if id_set != hash_key_set:
        extra = sorted(hash_key_set - id_set)
        missing = sorted(id_set - hash_key_set)
        errors.append(f"{label}: source_hashes keys mismatch evidence_node_ids (missing={missing}, extra={extra})")

    for nid in evidence_node_ids:
        if nid.startswith("mesh-") or ".mesh-" in nid:
            errors.append(f"{label}: quarantined mesh-* node ID forbidden: {nid}")
            continue
        if nid not in node_index:
            errors.append(f"{label}: evidence_node_id does not exist in canonical corpora: {nid}")
            continue
        expected_sha = node_index[nid].get("sha256")
        pinned_sha = source_hashes.get(nid)
        if not expected_sha or not pinned_sha or pinned_sha != expected_sha:
            errors.append(
                f"{label}: stale source_hash for {nid} (pinned={pinned_sha}, canonical={expected_sha})"
            )


def _check_promotion_rules(
    *,
    label: str,
    service_id: str,
    summary_text: str,
    dimension: str | None,
    evidence_node_ids: list[str],
    source_hashes: dict[str, str],
    legal_basis: list[dict[str, Any]],
    verification_status: dict[str, Any],
    node_index: dict[str, dict[str, Any]],
    coverage_map: dict[str, dict[str, dict[str, Any]]],
    human_verified_layers_total: int,
    errors: list[str],
) -> None:
    state = verification_status.get("display_state")
    if state not in VALID_DISPLAY_STATES:
        errors.append(f"{label}: invalid display_state={state!r}")
        return

    # Uncertain wording guard
    matched_unc = [tok for tok in UNCERTAIN_WORDING_TOKENS if tok in summary_text]
    if matched_unc and state in ("HUMAN_VERIFIED", "CURRENTNESS_VERIFIED", "MACHINE_VERIFIED"):
        errors.append(
            f"{label}: unlawful promotion to {state} while summary contains uncertain wording {matched_unc}"
        )

    # Human verified guard
    if state == "HUMAN_VERIFIED" and human_verified_layers_total == 0:
        errors.append(f"{label}: unlawful promotion to HUMAN_VERIFIED when verification-registry human_verified_layers == 0")

    # Evidence + layer coverage guards for promoted states
    if state in ("HUMAN_VERIFIED", "CURRENTNESS_VERIFIED", "MACHINE_VERIFIED"):
        if not evidence_node_ids:
            errors.append(f"{label}: unlawful promotion to {state} with empty evidence_node_ids")
        for nid in evidence_node_ids:
            if nid not in node_index or source_hashes.get(nid) != node_index[nid].get("sha256"):
                errors.append(f"{label}: unlawful promotion to {state} with invalid/stale evidence node {nid}")

        svc_fams = coverage_map.get(service_id, {})
        if dimension == "fees":
            eval_layers = ["remuneration_notification", "delegated_remuneration_criteria"]
        else:
            eval_layers = sorted({b["layer"] for b in legal_basis if isinstance(b, dict) and b.get("layer")}) or [
                "governing_standards_ordinance"
            ]

        for layer in eval_layers:
            fam = svc_fams.get(layer) or {}
            ib = (fam.get("item_body_verification") or {}).get("state", "MISSING")
            cu = (fam.get("currentness") or {}).get("state", "MISSING")
            hr = (fam.get("human_review") or {}).get("state", "NOT_REVIEWED")
            if ib != "PASS":
                errors.append(f"{label}: unlawful promotion to {state} when {service_id}.{layer} item_body_verification={ib}")
            if state in ("CURRENTNESS_VERIFIED", "HUMAN_VERIFIED") and cu != "PASS":
                errors.append(f"{label}: unlawful promotion to {state} when {service_id}.{layer} currentness={cu}")
            if state == "HUMAN_VERIFIED" and hr != "PASS":
                errors.append(f"{label}: unlawful promotion to HUMAN_VERIFIED when {service_id}.{layer} human_review={hr}")


def validate_compare_matrix(
    root: Path = ROOT,
    *,
    dimensions_path: Path | None = None,
    summaries_path: Path | None = None,
    generated_path: Path | None = None,
) -> list[str]:
    """Run all fail-closed validations and return a list of error strings (empty == PASS)."""
    errors: list[str] = []

    dim_file = dimensions_path or (root / "data/compare/dimensions.json")
    sum_file = summaries_path or (root / "data/compare/requirement-summaries.json")
    gen_file = generated_path or (root / "data/compare/service-comparison.generated.json")

    for p in (dim_file, sum_file, gen_file):
        if not p.is_file():
            errors.append(f"Missing required compare file: {p}")
    if errors:
        return errors

    dim_doc = json.loads(dim_file.read_text(encoding="utf-8"))
    sum_raw = sum_file.read_text(encoding="utf-8")
    gen_raw = gen_file.read_text(encoding="utf-8")
    sum_doc = json.loads(sum_raw)
    gen_doc = json.loads(gen_raw)

    vr_doc = json.loads((root / "data/verification-registry.json").read_text(encoding="utf-8"))
    human_verified_layers_total = int((vr_doc.get("summary") or {}).get("human_verified_layers") or 0)
    node_index = load_canonical_node_index(root)
    coverage_map = _load_coverage_map(root)
    q_ids, q_lines = _load_quarantined_signatures(root)

    # 1. Quarantine leakage scan across both requirement-summaries.json and service-comparison.generated.json
    for fname, raw_text in ((sum_file.name, sum_raw), (gen_file.name, gen_raw)):
        if "Research Mesh" in raw_text and "隔離候補" in raw_text:
            errors.append(f"{fname}: quarantined Research Mesh marker leaked into compare data")
        for qid in q_ids:
            if f'"{qid}"' in raw_text:
                errors.append(f"{fname}: quarantined requirement ID leaked: {qid}")
                break
        for line in q_lines:
            if line in raw_text:
                errors.append(f"{fname}: quarantined distinctive text leaked: {line[:50]}...")
                break

    # 2. Validate dimensions & presets
    dims = dim_doc.get("dimensions", [])
    presets = dim_doc.get("presets", [])
    dim_keys = [d.get("key") for d in dims if isinstance(d, dict)]
    if len(dim_keys) != 11:
        errors.append(f"dimensions.json: expected 11 dimensions, found {len(dim_keys)}")
    if len(presets) != 8:
        errors.append(f"dimensions.json: expected 8 presets, found {len(presets)}")

    # 3. Validate requirement-summaries.json items
    for req in sum_doc.get("requirements", []):
        rid = req.get("requirement_id", "<unknown>")
        for attr in REQUIRED_CELL_ATTRIBUTES:
            if attr not in req:
                errors.append(f"requirement-summaries[{rid}]: missing required attribute {attr}")
        _check_evidence_and_hashes(
            label=f"requirement-summaries[{rid}]",
            evidence_node_ids=req.get("evidence_node_ids") or [],
            source_hashes=req.get("source_hashes") or {},
            node_index=node_index,
            errors=errors,
        )

    for rr in sum_doc.get("reader_role_summaries", []):
        sid = rr.get("service_id", "<unknown>")
        _check_evidence_and_hashes(
            label=f"reader_role_summaries[{sid}]",
            evidence_node_ids=rr.get("evidence_node_ids") or [],
            source_hashes=rr.get("source_hashes") or {},
            node_index=node_index,
            errors=errors,
        )

    # 4. Validate service-comparison.generated.json cells
    services = gen_doc.get("services", {})
    if len(services) != 17:
        errors.append(f"service-comparison.generated.json: expected 17 compared services, found {len(services)}")

    actual_counts: Counter[str] = Counter()
    for sid, svc_obj in services.items():
        svc_dims = svc_obj.get("dimensions", {})
        for dkey in dim_keys:
            if dkey not in svc_dims:
                errors.append(f"service-comparison[{sid}]: missing dimension {dkey}")
                continue
            cell = svc_dims[dkey]
            cell_label = f"service-comparison[{sid}.{dkey}]"
            for attr in REQUIRED_CELL_ATTRIBUTES:
                if attr not in cell:
                    errors.append(f"{cell_label}: missing required attribute {attr}")
            vstatus = cell.get("verification_status")
            if not isinstance(vstatus, dict):
                errors.append(f"{cell_label}: missing verification_status object")
                continue

            _check_evidence_and_hashes(
                label=cell_label,
                evidence_node_ids=cell.get("evidence_node_ids") or [],
                source_hashes=cell.get("source_hashes") or {},
                node_index=node_index,
                errors=errors,
            )
            _check_promotion_rules(
                label=cell_label,
                service_id=sid,
                summary_text=str(cell.get("summary") or ""),
                dimension=dkey,
                evidence_node_ids=cell.get("evidence_node_ids") or [],
                source_hashes=cell.get("source_hashes") or {},
                legal_basis=cell.get("legal_basis") or [],
                verification_status=vstatus,
                node_index=node_index,
                coverage_map=coverage_map,
                human_verified_layers_total=human_verified_layers_total,
                errors=errors,
            )
            st = vstatus.get("display_state")
            if isinstance(st, str):
                actual_counts[st] += 1

    # Check summary counts consistency
    reported_counts = (gen_doc.get("summary") or {}).get("display_state_counts") or {}
    for st in VALID_DISPLAY_STATES:
        if reported_counts.get(st) != actual_counts.get(st, 0):
            errors.append(
                f"summary.display_state_counts[{st}]={reported_counts.get(st)} != actual {actual_counts.get(st, 0)}"
            )

    # 5. Validate 39-service index summaries
    idx_list = gen_doc.get("service_index_summaries", [])
    if len(idx_list) != 39:
        errors.append(f"service_index_summaries: expected 39 services, found {len(idx_list)}")
    for entry in idx_list:
        sid = entry.get("service_id", "<unknown>")
        lbl = f"service_index_summaries[{sid}]"
        _check_evidence_and_hashes(
            label=lbl,
            evidence_node_ids=entry.get("evidence_node_ids") or [],
            source_hashes=entry.get("source_hashes") or {},
            node_index=node_index,
            errors=errors,
        )
        vstatus = entry.get("verification_status")
        if isinstance(vstatus, dict):
            _check_promotion_rules(
                label=lbl,
                service_id=sid,
                summary_text=str(entry.get("roles_summary") or ""),
                dimension=None,
                evidence_node_ids=entry.get("evidence_node_ids") or [],
                source_hashes=entry.get("source_hashes") or {},
                legal_basis=entry.get("legal_basis") or [],
                verification_status=vstatus,
                node_index=node_index,
                coverage_map=coverage_map,
                human_verified_layers_total=human_verified_layers_total,
                errors=errors,
            )

    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Fail-closed validator for canonical compare matrix.")
    parser.add_argument("--generated", type=Path, default=None, help="Optional override path for generated JSON.")
    args = parser.parse_args(argv)

    errors = validate_compare_matrix(ROOT, generated_path=args.generated)
    if errors:
        print(f"FAIL: {len(errors)} compare matrix validation error(s):", file=sys.stderr)
        for err in errors[:50]:
            print(f"  - {err}", file=sys.stderr)
        return 1

    gen_doc = json.loads((args.generated or (ROOT / "data/compare/service-comparison.generated.json")).read_text(encoding="utf-8"))
    summary = gen_doc["summary"]
    print(
        "PASS: compare matrix integrity verified "
        f"(cells={summary['total_cells']}, index={summary['service_index_count']}, "
        f"states={json.dumps(summary['display_state_counts'], ensure_ascii=False)})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
