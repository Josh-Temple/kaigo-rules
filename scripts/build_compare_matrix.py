#!/usr/bin/env python3
"""Build data/compare/service-comparison.generated.json from canonical sources.

Replaces hardcoded comparison data in UI builders with a deterministic,
canonical-node-bound, hash-pinned, 6-state mechanically classified matrix.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent

VALID_DISPLAY_STATES = (
    "HUMAN_VERIFIED",
    "CURRENTNESS_VERIFIED",
    "MACHINE_VERIFIED",
    "UNVERIFIED",
    "NOT_COMPARABLE",
    "NOT_INGESTED",
)

DISPLAY_STATE_LABELS: dict[str, str] = {
    "HUMAN_VERIFIED": "人手確認済み",
    "CURRENTNESS_VERIFIED": "現行性確認済み",
    "MACHINE_VERIFIED": "機械照合済み",
    "UNVERIFIED": "未確認",
    "NOT_COMPARABLE": "比較不能",
    "NOT_INGESTED": "未収載",
}

UNCERTAIN_WORDING_TOKENS = (
    "未確認",
    "原典で確認",
    "原典確認",
)

REQUIRED_CELL_ATTRIBUTES = (
    "requirement_id",
    "service_id",
    "dimension",
    "summary",
    "applicability_conditions",
    "exceptions",
    "legal_basis",
    "evidence_node_ids",
    "source_hashes",
    "effective_from",
    "effective_to",
    "last_verified_at",
    "source_origin",
    "not_comparable_reason",
    "link_target",
)

STANDARD_NODE_FILES = (
    "data/ordinance37-nodes.json",
    "data/care-insurance-act-nodes.json",
    "data/notice-nodes.json",
    "data/shared/standards/care-management-standards/nodes.json",
    "data/shared/standards/community-based-standards/nodes.json",
    "data/shared/standards/elderly-welfare-facility-standards/nodes.json",
    "data/shared/standards/geriatric-health-services-facility-standards/nodes.json",
    "data/shared/standards/long-term-care-medical-facility-standards/nodes.json",
    "data/shared/standards/preventive-community-based-standards/nodes.json",
    "data/shared/standards/preventive-services-standards/nodes.json",
    "data/shared/standards/preventive-support-standards/nodes.json",
)


def is_quarantined_handbook_requirement(req: dict[str, Any]) -> bool:
    """Mirror scripts/prepare_handbook_publication_boundary.py fail-closed rule."""
    rid = str(req.get("id", ""))
    desc = str(req.get("description", ""))
    return rid.startswith("mesh-") or ("Research Mesh" in desc and "隔離候補" in desc)


def _sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def load_canonical_node_index(root: Path) -> dict[str, dict[str, Any]]:
    """Load all canonical node IDs and their authoritative SHA-256 text hashes."""
    index: dict[str, dict[str, Any]] = {}

    for rel in STANDARD_NODE_FILES:
        path = root / rel
        if not path.is_file():
            continue
        raw = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(raw, list):
            continue
        for item in raw:
            if not isinstance(item, dict):
                continue
            nid = item.get("id")
            if not isinstance(nid, str) or not nid:
                continue
            sha = item.get("text_sha256")
            if not isinstance(sha, str) or not sha:
                text = item.get("official_text")
                sha = _sha256_text(text) if isinstance(text, str) else None
            index[nid] = {
                "id": nid,
                "sha256": sha,
                "source_file": rel,
                "article_title": item.get("article_title") or "",
                "caption": item.get("caption") or "",
            }

    # Remuneration notification current text (fee.<service>.*)
    remun_text_path = root / "data/remuneration-current-text.json"
    if remun_text_path.is_file():
        raw = json.loads(remun_text_path.read_text(encoding="utf-8"))
        if isinstance(raw, list):
            for item in raw:
                if not isinstance(item, dict):
                    continue
                fid = item.get("fee_id")
                if not isinstance(fid, str) or not fid:
                    continue
                sha = item.get("text_sha256")
                if not isinstance(sha, str) or not sha:
                    text = item.get("official_text")
                    sha = _sha256_text(text) if isinstance(text, str) else None
                index[fid] = {
                    "id": fid,
                    "sha256": sha,
                    "source_file": "data/remuneration-current-text.json",
                    "source_id": item.get("source_id") or "remuneration-notification",
                }

    # Legacy delegated remuneration nodes (calc27.*)
    deleg_legacy_path = root / "data/remuneration-delegated-nodes.json"
    if deleg_legacy_path.is_file():
        raw = json.loads(deleg_legacy_path.read_text(encoding="utf-8"))
        if isinstance(raw, list):
            for item in raw:
                if not isinstance(item, dict):
                    continue
                nid = item.get("id")
                if not isinstance(nid, str) or not nid:
                    continue
                sha = item.get("text_sha256")
                if not isinstance(sha, str) or not sha:
                    text = item.get("official_text")
                    sha = _sha256_text(text) if isinstance(text, str) else None
                index[nid] = {
                    "id": nid,
                    "sha256": sha,
                    "source_file": "data/remuneration-delegated-nodes.json",
                    "source_id": item.get("source_id") or "delegated-remuneration",
                }

    # Shared delegated remuneration national corpus (notice27.*, notice95.*, notice96.*)
    deleg_shared_path = root / "data/shared/remuneration-delegated/national-corpus.json"
    if deleg_shared_path.is_file():
        raw = json.loads(deleg_shared_path.read_text(encoding="utf-8"))
        nodes = raw.get("nodes", []) if isinstance(raw, dict) else []
        for item in nodes:
            if not isinstance(item, dict):
                continue
            nid = item.get("canonical_node_id")
            if not isinstance(nid, str) or not nid:
                continue
            sha = item.get("text_sha256")
            index[nid] = {
                "id": nid,
                "sha256": sha if isinstance(sha, str) and sha else None,
                "source_file": "data/shared/remuneration-delegated/national-corpus.json",
                "source_id": item.get("source_id") or "delegated-remuneration",
                "heading": item.get("heading") or "",
            }

    # Non-quarantined handbook-content.json items (38 items max; 522 mesh-* strictly excluded)
    handbook_path = root / "data/handbook-content.json"
    if handbook_path.is_file():
        hc = json.loads(handbook_path.read_text(encoding="utf-8"))
        for sid, svc in (hc.get("services") or {}).items():
            for ch_id, ch in (svc.get("chapters") or {}).items():
                for field in ("role_sections", "rule_sections"):
                    for sec in ch.get(field) or []:
                        sec_id = sec.get("id", "")
                        for req in sec.get("requirements") or []:
                            if not isinstance(req, dict):
                                continue
                            if is_quarantined_handbook_requirement(req):
                                continue
                            rid = req.get("id", "")
                            desc = req.get("description", "")
                            key = f"handbook.{sid}.{ch_id}.{sec_id}.{rid}"
                            index[key] = {
                                "id": key,
                                "sha256": _sha256_text(desc),
                                "source_file": "data/handbook-content.json",
                            }

    return index


def _load_coverage_map(root: Path) -> dict[str, dict[str, dict[str, Any]]]:
    cov = json.loads((root / "data/database-coverage-matrix.generated.json").read_text(encoding="utf-8"))
    out: dict[str, dict[str, dict[str, Any]]] = {}
    for svc in cov.get("services", []):
        sid = svc.get("service_id")
        if not isinstance(sid, str):
            continue
        out[sid] = {
            fam["source_family"]: fam
            for fam in svc.get("source_families", [])
            if isinstance(fam, dict) and isinstance(fam.get("source_family"), str)
        }
    return out


def _load_allowlist_cells(root: Path) -> set[tuple[str, str]]:
    bpa = json.loads((root / "data/bounded-publication-allowlist.json").read_text(encoding="utf-8"))
    cells: set[tuple[str, str]] = set()
    for entry in bpa.get("publication_cell_allowlist", []):
        if isinstance(entry, dict):
            sid = entry.get("service_id")
            sf = entry.get("source_family")
            if isinstance(sid, str) and isinstance(sf, str):
                cells.add((sid, sf))
    return cells


def _load_service_labels(root: Path) -> dict[str, str]:
    labels: dict[str, str] = {}
    gen_path = root / "data/handbook.generated.json"
    if gen_path.is_file():
        gen = json.loads(gen_path.read_text(encoding="utf-8"))
        for svc in gen.get("services", []):
            sid, lbl = svc.get("service_id"), svc.get("label")
            if isinstance(sid, str) and isinstance(lbl, str):
                labels[sid] = lbl
    manifest_path = root / "data/services/manifest.json"
    if manifest_path.is_file():
        mf = json.loads(manifest_path.read_text(encoding="utf-8"))
        for svc in mf.get("services", []):
            sid = svc.get("service_id") or svc.get("id")
            lbl = svc.get("label") or svc.get("name")
            if isinstance(sid, str) and isinstance(lbl, str) and sid not in labels:
                labels[sid] = lbl
    return labels


def _find_uncertain_tokens(text: str) -> list[str]:
    return [tok for tok in UNCERTAIN_WORDING_TOKENS if tok in text]


def classify_cell_verification(
    *,
    service_id: str,
    summary: str,
    source_origin: str,
    not_comparable_reason: str | None,
    legal_basis: list[dict[str, Any]],
    evidence_node_ids: list[str],
    source_hashes: dict[str, str],
    required_layers: list[str],
    node_index: dict[str, dict[str, Any]],
    coverage_map: dict[str, dict[str, dict[str, Any]]],
    allowlist_cells: set[tuple[str, str]],
    human_verified_layers_total: int,
    missing_if_layers_not_established: list[str] | None = None,
) -> dict[str, Any]:
    """Strictly and mechanically classify a cell into one of the 6 display states."""
    svc_fams = coverage_map.get(service_id, {})
    layers_to_inspect = sorted(
        {
            *(b.get("layer") for b in legal_basis if isinstance(b, dict) and isinstance(b.get("layer"), str)),
            *required_layers,
            *(missing_if_layers_not_established or []),
        }
    )

    layer_states: dict[str, dict[str, Any]] = {}
    for layer in layers_to_inspect:
        fam = svc_fams.get(layer) or {}
        layer_states[layer] = {
            "ingestion": (fam.get("ingestion") or {}).get("state", "MISSING"),
            "item_body_verification": (fam.get("item_body_verification") or {}).get("state", "MISSING"),
            "currentness": (fam.get("currentness") or {}).get("state", "MISSING"),
            "human_review": (fam.get("human_review") or {}).get("state", "NOT_REVIEWED"),
            "bounded_publication_ready": (service_id, layer) in allowlist_cells,
        }

    missing_nodes = [nid for nid in evidence_node_ids if nid not in node_index]
    mismatched_hashes: list[str] = []
    for nid in evidence_node_ids:
        if nid in node_index:
            expected = node_index[nid].get("sha256")
            pinned = source_hashes.get(nid)
            if not expected or not pinned or pinned != expected:
                mismatched_hashes.append(nid)

    all_nodes_found = bool(evidence_node_ids) and not missing_nodes
    all_hashes_match = all_nodes_found and not mismatched_hashes and set(source_hashes.keys()) == set(evidence_node_ids)
    matched_uncertain = _find_uncertain_tokens(summary)
    has_uncertain = bool(matched_uncertain)

    reasons: list[str] = []

    # 1. NOT_COMPARABLE
    if source_origin == "NOT_APPLICABLE" or (isinstance(not_comparable_reason, str) and not_comparable_reason.strip()):
        display_state = "NOT_COMPARABLE"
        reasons.append("not_applicable_or_out_of_scope")
    else:
        # 2. NOT_INGESTED
        not_ingested_layers = []
        for layer in (missing_if_layers_not_established or required_layers):
            st = layer_states.get(layer, {})
            if st.get("ingestion") in ("MISSING", "NOT_ESTABLISHED") or st.get("item_body_verification") in ("MISSING", "NOT_ESTABLISHED"):
                not_ingested_layers.append(layer)

        if not_ingested_layers:
            display_state = "NOT_INGESTED"
            reasons.append(f"coverage_not_ingested:{','.join(not_ingested_layers)}")
        else:
            # 3. Check evidence + hashes + uncertain wording + item_body_verification
            eval_layers = required_layers or [b["layer"] for b in legal_basis if isinstance(b, dict) and b.get("layer")]
            body_pass = bool(eval_layers) and all(
                layer_states.get(ly, {}).get("item_body_verification") == "PASS" for ly in eval_layers
            )
            currentness_pass = bool(eval_layers) and all(
                layer_states.get(ly, {}).get("currentness") == "PASS" for ly in eval_layers
            )
            human_pass = (
                human_verified_layers_total > 0
                and bool(eval_layers)
                and all(layer_states.get(ly, {}).get("human_review") == "PASS" for ly in eval_layers)
            )

            if not evidence_node_ids:
                reasons.append("no_evidence_nodes")
            if missing_nodes:
                reasons.append(f"missing_nodes:{','.join(missing_nodes)}")
            if mismatched_hashes:
                reasons.append(f"hash_mismatch:{','.join(mismatched_hashes)}")
            if has_uncertain:
                reasons.append(f"uncertain_wording:{','.join(matched_uncertain)}")
            if not body_pass:
                reasons.append("item_body_verification_not_pass")

            if not all_nodes_found or not all_hashes_match or has_uncertain or not body_pass:
                display_state = "UNVERIFIED"
            elif human_pass and currentness_pass:
                display_state = "HUMAN_VERIFIED"
                reasons.append("human_and_currentness_verified")
            elif currentness_pass:
                display_state = "CURRENTNESS_VERIFIED"
                reasons.append("item_body_and_currentness_pass")
            else:
                display_state = "MACHINE_VERIFIED"
                reasons.append("item_body_pass_currentness_below_pass")

    return {
        "display_state": display_state,
        "display_label": DISPLAY_STATE_LABELS[display_state],
        "human_verified": display_state == "HUMAN_VERIFIED",
        "currentness_verified": display_state in ("HUMAN_VERIFIED", "CURRENTNESS_VERIFIED"),
        "machine_verified": display_state in ("HUMAN_VERIFIED", "CURRENTNESS_VERIFIED", "MACHINE_VERIFIED"),
        "all_evidence_nodes_found": all_nodes_found,
        "all_source_hashes_match": all_hashes_match,
        "has_uncertain_wording": has_uncertain,
        "matched_uncertain_tokens": matched_uncertain,
        "layer_states": layer_states,
        "reasons": reasons,
    }


def _build_fees_cell_for_service(
    *,
    service_id: str,
    node_index: dict[str, dict[str, Any]],
    coverage_map: dict[str, dict[str, dict[str, Any]]],
    allowlist_cells: set[tuple[str, str]],
    human_verified_layers_total: int,
    delegated_app_map: dict[str, dict[str, Any]],
    remun_assurance_map: dict[str, dict[str, Any]],
    remun_fee_nodes_by_service: dict[str, list[str]],
) -> dict[str, Any]:
    """Mechanically generate the fees dimension cell for any service with zero service-ID hardcoding."""
    fams = coverage_map.get(service_id, {})
    remun_fam = fams.get("remuneration_notification") or {}
    deleg_fam = fams.get("delegated_remuneration_criteria") or {}
    guid_fam = fams.get("fee_calculation_guidance") or {}

    remun_ib = (remun_fam.get("item_body_verification") or {}).get("state", "MISSING")
    remun_cu = (remun_fam.get("currentness") or {}).get("state", "MISSING")
    deleg_ib = (deleg_fam.get("item_body_verification") or {}).get("state", "MISSING")
    deleg_cu = (deleg_fam.get("currentness") or {}).get("state", "MISSING")
    guid_ib = (guid_fam.get("item_body_verification") or {}).get("state", "MISSING")

    # Gather canonical fee evidence nodes dynamically
    fee_body_ids = remun_fee_nodes_by_service.get(service_id, [])
    deleg_entry = delegated_app_map.get(service_id) or {}
    deleg_mapped_ids = [
        nid for nid in (deleg_entry.get("mapped_node_ids") or [])
        if isinstance(nid, str) and nid in node_index and node_index[nid].get("sha256")
    ]
    remun_assur = remun_assurance_map.get(service_id) or {}
    indexed_count = int(remun_assur.get("indexed_node_count") or 0)

    # Pin up to 5 representative nodes per layer for compact, verifiable hash pinning
    evidence_node_ids: list[str] = []
    for nid in fee_body_ids[:5]:
        if nid not in evidence_node_ids:
            evidence_node_ids.append(nid)
    for nid in deleg_mapped_ids[:5]:
        if nid not in evidence_node_ids:
            evidence_node_ids.append(nid)

    source_hashes = {
        nid: node_index[nid]["sha256"]
        for nid in evidence_node_ids
        if nid in node_index and node_index[nid].get("sha256")
    }

    legal_basis: list[dict[str, str]] = [
        {
            "source_id": "remuneration-notification",
            "citation": f"報酬告示（収載本文{len(fee_body_ids)}件／索引{indexed_count}件・本文照合:{remun_ib}・現行性:{remun_cu}）",
            "layer": "remuneration_notification",
        },
        {
            "source_id": "delegated-remuneration-criteria",
            "citation": f"別告示・大臣基準（紐付け{len(deleg_mapped_ids)}件・本文照合:{deleg_ib}・現行性:{deleg_cu}）",
            "layer": "delegated_remuneration_criteria",
        },
        {
            "source_id": "fee-calculation-guidance",
            "citation": f"算定上の留意事項通知（本文照合:{guid_ib}）",
            "layer": "fee_calculation_guidance",
        },
    ]

    state_ja = {
        "PASS": "確認済",
        "PARTIAL": "一部収載",
        "NOT_ESTABLISHED": "未収載（未整備）",
        "MISSING": "未収載",
    }
    summary_parts = [
        f"報酬告示：{state_ja.get(remun_ib, remun_ib)}",
        f"別告示（大臣基準）：{state_ja.get(deleg_ib, deleg_ib)}（{len(deleg_mapped_ids)}項目紐付け）",
        f"算定上の留意事項：{state_ja.get(guid_ib, guid_ib)}",
    ]
    if remun_ib == "PASS" and fee_body_ids:
        summary_parts.append("基本報酬・主要加算・減算の算定項目を報酬正本データから照合可能。")
        link_target = "fees:index"
        source_origin = "CANONICAL_NODE_DERIVED"
    else:
        summary_parts.append("共通加算・減算（処遇改善・BCP・虐待防止等）は横断ガイドと各手引の加算・減算章を参照。")
        link_target = "handbook:additions"
        source_origin = "CANONICAL_NODE_DERIVED" if evidence_node_ids else "UNVERIFIED_CANDIDATE"

    summary = " / ".join(summary_parts)

    verification_status = classify_cell_verification(
        service_id=service_id,
        summary=summary,
        source_origin=source_origin,
        not_comparable_reason=None,
        legal_basis=legal_basis,
        evidence_node_ids=evidence_node_ids,
        source_hashes=source_hashes,
        required_layers=["remuneration_notification", "delegated_remuneration_criteria"],
        missing_if_layers_not_established=["remuneration_notification", "fee_calculation_guidance"],
        node_index=node_index,
        coverage_map=coverage_map,
        allowlist_cells=allowlist_cells,
        human_verified_layers_total=human_verified_layers_total,
    )

    return {
        "requirement_id": f"cmp.{service_id}.fees",
        "service_id": service_id,
        "dimension": "fees",
        "summary": summary,
        "applicability_conditions": f"{service_id} の介護報酬算定（基本報酬・加算・減算）",
        "exceptions": "地域区分単価・経過措置・届出要件および令和6年・令和8年改定の詳細は原典告示・留意事項通知に依拠。",
        "legal_basis": legal_basis,
        "evidence_node_ids": evidence_node_ids,
        "source_hashes": source_hashes,
        "effective_from": "2024-04-01",
        "effective_to": None,
        "last_verified_at": None,
        "source_origin": source_origin,
        "not_comparable_reason": None,
        "link_target": link_target,
        "verification_status": verification_status,
        "coverage_snapshot": {
            "remuneration_notification": {"item_body_verification": remun_ib, "currentness": remun_cu, "body_node_count": len(fee_body_ids), "indexed_node_count": indexed_count},
            "delegated_remuneration_criteria": {"item_body_verification": deleg_ib, "currentness": deleg_cu, "mapped_node_count": len(deleg_mapped_ids)},
            "fee_calculation_guidance": {"item_body_verification": guid_ib},
        },
    }


def build_compare_matrix_data(root: Path = ROOT) -> dict[str, Any]:
    """Build the complete service-comparison.generated.json dictionary."""
    dimensions_doc = json.loads((root / "data/compare/dimensions.json").read_text(encoding="utf-8"))
    summaries_doc = json.loads((root / "data/compare/requirement-summaries.json").read_text(encoding="utf-8"))
    vr_doc = json.loads((root / "data/verification-registry.json").read_text(encoding="utf-8"))
    nav_doc = json.loads((root / "data/public-service-navigation.json").read_text(encoding="utf-8"))
    handbook_doc = json.loads((root / "data/handbook-content.json").read_text(encoding="utf-8"))

    node_index = load_canonical_node_index(root)
    coverage_map = _load_coverage_map(root)
    allowlist_cells = _load_allowlist_cells(root)
    service_labels = _load_service_labels(root)
    human_verified_layers_total = int((vr_doc.get("summary") or {}).get("human_verified_layers") or 0)

    # Load dynamic remuneration corpora
    deleg_app_doc = json.loads(
        (root / "data/shared/remuneration-delegated/service-applicability.json").read_text(encoding="utf-8")
    )
    delegated_app_map = {
        s["service_id"]: s for s in deleg_app_doc.get("services", []) if isinstance(s, dict) and s.get("service_id")
    }
    remun_assur_doc = json.loads(
        (root / "data/shared/remuneration-notification/service-item-body-assurance.json").read_text(encoding="utf-8")
    )
    remun_assurance_map = {
        s["service_id"]: s for s in remun_assur_doc.get("services", []) if isinstance(s, dict) and s.get("service_id")
    }

    # Index remuneration-current-text.json fee_ids dynamically by service_id (fee.<service_id>.*)
    remun_fee_nodes_by_service: dict[str, list[str]] = {}
    remun_text_path = root / "data/remuneration-current-text.json"
    if remun_text_path.is_file():
        for item in json.loads(remun_text_path.read_text(encoding="utf-8")):
            fid = item.get("fee_id")
            if isinstance(fid, str) and fid.startswith("fee."):
                parts = fid.split(".")
                if len(parts) >= 3:
                    remun_fee_nodes_by_service.setdefault(parts[1], []).append(fid)

    dim_by_key = {d["key"]: d for d in dimensions_doc["dimensions"]}
    dim_order = [d["key"] for d in dimensions_doc["dimensions"]]

    # Index requirement-summaries by (service_id, dimension)
    req_by_key: dict[tuple[str, str], dict[str, Any]] = {}
    for req in summaries_doc.get("requirements", []):
        req_by_key[(req["service_id"], req["dimension"])] = req

    services_meta = summaries_doc.get("services", {})
    services_out: dict[str, dict[str, Any]] = {}
    state_counts: Counter[str] = Counter()

    for sid, meta in services_meta.items():
        dims_out: dict[str, dict[str, Any]] = {}
        for dim_key in dim_order:
            if dim_key == "fees":
                cell = _build_fees_cell_for_service(
                    service_id=sid,
                    node_index=node_index,
                    coverage_map=coverage_map,
                    allowlist_cells=allowlist_cells,
                    human_verified_layers_total=human_verified_layers_total,
                    delegated_app_map=delegated_app_map,
                    remun_assurance_map=remun_assurance_map,
                    remun_fee_nodes_by_service=remun_fee_nodes_by_service,
                )
            else:
                src_req = req_by_key[(sid, dim_key)]
                default_layer = dim_by_key[dim_key]["default_layer"]
                vstatus = classify_cell_verification(
                    service_id=sid,
                    summary=src_req["summary"],
                    source_origin=src_req["source_origin"],
                    not_comparable_reason=src_req.get("not_comparable_reason"),
                    legal_basis=src_req.get("legal_basis") or [],
                    evidence_node_ids=src_req.get("evidence_node_ids") or [],
                    source_hashes=src_req.get("source_hashes") or {},
                    required_layers=[default_layer],
                    node_index=node_index,
                    coverage_map=coverage_map,
                    allowlist_cells=allowlist_cells,
                    human_verified_layers_total=human_verified_layers_total,
                )
                cell = {k: src_req.get(k) for k in REQUIRED_CELL_ATTRIBUTES}
                cell["verification_status"] = vstatus

            state_counts[cell["verification_status"]["display_state"]] += 1
            dims_out[dim_key] = cell

        services_out[sid] = {
            "service_id": sid,
            "label": service_labels.get(sid, sid),
            "source_basis": meta["source_basis"],
            "governing_corpus_id": meta["governing_corpus_id"],
            "ordinance_label": meta["ordinance_label"],
            "dimensions": dims_out,
        }

    # Build 39-service index summaries (strictly excluding quarantined 522 mesh-* items)
    reader_role_map = {
        r["service_id"]: r for r in summaries_doc.get("reader_role_summaries", []) if isinstance(r, dict)
    }
    handbook_services = handbook_doc.get("services", {}) if isinstance(handbook_doc, dict) else {}
    service_index_summaries: list[dict[str, Any]] = []
    index_state_counts: Counter[str] = Counter()

    for group in nav_doc.get("groups", []):
        group_label = str(group.get("label", ""))
        for unit in group.get("units", []):
            for sid in unit.get("service_ids", []):
                svc_content = handbook_services.get(sid, {})
                chapters = svc_content.get("chapters", {}) if isinstance(svc_content, dict) else {}
                staffing_ch = chapters.get("staffing", {}) if isinstance(chapters, dict) else {}
                role_sections = staffing_ch.get("role_sections") if isinstance(staffing_ch, dict) else None

                public_titles: list[str] = []
                public_hb_node_ids: list[str] = []
                if isinstance(role_sections, list):
                    for sec in role_sections:
                        if not isinstance(sec, dict):
                            continue
                        reqs = sec.get("requirements")
                        if not isinstance(reqs, list):
                            continue
                        pub_reqs = [
                            r for r in reqs if isinstance(r, dict) and not is_quarantined_handbook_requirement(r)
                        ]
                        if not pub_reqs:
                            continue
                        title_str = str(sec.get("title", "")).strip()
                        if title_str and title_str not in public_titles:
                            public_titles.append(title_str)
                        sec_id = sec.get("id", "")
                        for pr in pub_reqs:
                            hb_key = f"handbook.{sid}.staffing.{sec_id}.{pr.get('id', '')}"
                            if hb_key in node_index:
                                public_hb_node_ids.append(hb_key)

                if public_titles:
                    if len(public_titles) > 6:
                        roles_summary = "・".join(public_titles[:6]) + f"（ほか{len(public_titles) - 6}項目）"
                    else:
                        roles_summary = "・".join(public_titles)
                    ev_ids = public_hb_node_ids
                    src_hashes = {nid: node_index[nid]["sha256"] for nid in ev_ids if nid in node_index}
                    basis = [
                        {
                            "source_id": "handbook-content-public",
                            "citation": f"公開手引（非隔離）人員基準 {len(ev_ids)}項目",
                            "layer": "governing_standards_ordinance",
                        }
                    ]
                    origin = "CANONICAL_NODE_DERIVED"
                    vstatus = classify_cell_verification(
                        service_id=sid,
                        summary=roles_summary,
                        source_origin=origin,
                        not_comparable_reason=None,
                        legal_basis=basis,
                        evidence_node_ids=ev_ids,
                        source_hashes=src_hashes,
                        required_layers=["governing_standards_ordinance"],
                        node_index=node_index,
                        coverage_map=coverage_map,
                        allowlist_cells=allowlist_cells,
                        human_verified_layers_total=human_verified_layers_total,
                    )
                elif sid in reader_role_map:
                    rr = reader_role_map[sid]
                    roles_summary = rr["summary"]
                    ev_ids = rr.get("evidence_node_ids") or []
                    src_hashes = rr.get("source_hashes") or {}
                    basis = rr.get("legal_basis") or []
                    origin = rr.get("source_origin") or "CURATED_DERIVED_SUMMARY"
                    vstatus = classify_cell_verification(
                        service_id=sid,
                        summary=roles_summary,
                        source_origin=origin,
                        not_comparable_reason=None,
                        legal_basis=basis,
                        evidence_node_ids=ev_ids,
                        source_hashes=src_hashes,
                        required_layers=["governing_standards_ordinance"],
                        node_index=node_index,
                        coverage_map=coverage_map,
                        allowlist_cells=allowlist_cells,
                        human_verified_layers_total=human_verified_layers_total,
                    )
                else:
                    roles_summary = "個別手引の人員基準・原典省令を参照（比較要約未収載）"
                    ev_ids = []
                    src_hashes = {}
                    basis = []
                    origin = "UNVERIFIED_CANDIDATE"
                    vstatus = {
                        "display_state": "NOT_INGESTED",
                        "display_label": DISPLAY_STATE_LABELS["NOT_INGESTED"],
                        "human_verified": False,
                        "currentness_verified": False,
                        "machine_verified": False,
                        "all_evidence_nodes_found": False,
                        "all_source_hashes_match": False,
                        "has_uncertain_wording": False,
                        "matched_uncertain_tokens": [],
                        "layer_states": {
                            "governing_standards_ordinance": {
                                "ingestion": ((coverage_map.get(sid, {}).get("governing_standards_ordinance") or {}).get("ingestion") or {}).get("state", "MISSING"),
                                "item_body_verification": ((coverage_map.get(sid, {}).get("governing_standards_ordinance") or {}).get("item_body_verification") or {}).get("state", "MISSING"),
                                "currentness": ((coverage_map.get(sid, {}).get("governing_standards_ordinance") or {}).get("currentness") or {}).get("state", "MISSING"),
                                "human_review": ((coverage_map.get(sid, {}).get("governing_standards_ordinance") or {}).get("human_review") or {}).get("state", "NOT_REVIEWED"),
                                "bounded_publication_ready": (sid, "governing_standards_ordinance") in allowlist_cells,
                            }
                        },
                        "reasons": ["compare_role_summary_not_ingested"],
                    }

                index_state_counts[vstatus["display_state"]] += 1
                service_index_summaries.append(
                    {
                        "service_id": sid,
                        "label": service_labels.get(sid, sid),
                        "group_label": group_label,
                        "roles_summary": roles_summary,
                        "source_origin": origin,
                        "legal_basis": basis,
                        "evidence_node_ids": ev_ids,
                        "source_hashes": src_hashes,
                        "link_target": "handbook:staffing",
                        "verification_status": vstatus,
                    }
                )

    display_state_counts = {state: state_counts.get(state, 0) for state in VALID_DISPLAY_STATES}
    index_display_state_counts = {state: index_state_counts.get(state, 0) for state in VALID_DISPLAY_STATES}

    return {
        "format_version": 1,
        "schema": "kaigo-rules.compare.service-comparison.generated.v1",
        "generated_by": "scripts/build_compare_matrix.py",
        "policy": {
            "verification_layers_never_collapsed": True,
            "manual_verified_strings_ignored": True,
            "quarantined_mesh_items_excluded": True,
            "fees_hardcoding_prohibited": True,
            "human_verified_layers_in_registry": human_verified_layers_total,
        },
        "display_state_labels": DISPLAY_STATE_LABELS,
        "default_pair": dimensions_doc["default_pair"],
        "dimensions": dimensions_doc["dimensions"],
        "presets": dimensions_doc["presets"],
        "summary": {
            "compared_services_count": len(services_out),
            "dimensions_count": len(dim_order),
            "total_cells": sum(display_state_counts.values()),
            "display_state_counts": display_state_counts,
            "service_index_count": len(service_index_summaries),
            "service_index_state_counts": index_display_state_counts,
        },
        "services": services_out,
        "service_index_summaries": service_index_summaries,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build canonical service comparison matrix JSON.")
    parser.add_argument("--check", action="store_true", help="Verify generated output is up to date without writing.")
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "data/compare/service-comparison.generated.json",
        help="Output JSON path.",
    )
    args = parser.parse_args(argv)

    built = build_compare_matrix_data(ROOT)
    serialized = json.dumps(built, ensure_ascii=False, indent=2) + "\n"

    if args.check:
        if not args.output.is_file():
            print(f"MISSING: {args.output}", file=sys.stderr)
            return 1
        existing = args.output.read_text(encoding="utf-8")
        if existing != serialized:
            print(f"STALE: {args.output} does not match current canonical inputs.", file=sys.stderr)
            return 1
        print(f"OK: {args.output} is up to date ({built['summary']['total_cells']} cells).")
        return 0

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(serialized, encoding="utf-8")
    print(
        f"Generated {args.output}: {built['summary']['total_cells']} cells, "
        f"counts={json.dumps(built['summary']['display_state_counts'], ensure_ascii=False)}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
