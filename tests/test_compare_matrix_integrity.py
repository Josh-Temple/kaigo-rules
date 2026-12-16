#!/usr/bin/env python3
"""Integrity tests for canonical compare matrix builder and validator (Phase 3A)."""
from __future__ import annotations

import copy
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

from build_compare_matrix import (
    REQUIRED_CELL_ATTRIBUTES,
    VALID_DISPLAY_STATES,
    build_compare_matrix_data,
    classify_cell_verification,
    load_canonical_node_index,
)
from validate_compare_matrix import _load_quarantined_signatures, validate_compare_matrix


class TestCompareMatrixIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.gen_path = ROOT / "data/compare/service-comparison.generated.json"
        cls.sum_path = ROOT / "data/compare/requirement-summaries.json"
        cls.dim_path = ROOT / "data/compare/dimensions.json"
        cls.gen_doc = json.loads(cls.gen_path.read_text(encoding="utf-8"))
        cls.sum_doc = json.loads(cls.sum_path.read_text(encoding="utf-8"))
        cls.dim_doc = json.loads(cls.dim_path.read_text(encoding="utf-8"))

    def test_builder_check_and_validator_pass(self) -> None:
        check_res = subprocess.run(
            [sys.executable, str(SCRIPTS_DIR / "build_compare_matrix.py"), "--check"],
            cwd=str(ROOT),
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(check_res.returncode, 0, msg=check_res.stderr or check_res.stdout)

        errors = validate_compare_matrix(ROOT)
        self.assertEqual(errors, [], msg=f"Unexpected validation errors: {errors}")

    def test_required_attributes_dimensions_presets_and_counts(self) -> None:
        self.assertEqual(len(self.dim_doc["dimensions"]), 11)
        self.assertEqual(len(self.dim_doc["presets"]), 8)
        self.assertEqual(self.gen_doc["summary"]["compared_services_count"], 17)
        self.assertEqual(self.gen_doc["summary"]["dimensions_count"], 11)
        self.assertEqual(self.gen_doc["summary"]["total_cells"], 187)
        self.assertEqual(len(self.gen_doc["service_index_summaries"]), 39)
        self.assertEqual(self.gen_doc["summary"]["display_state_counts"]["HUMAN_VERIFIED"], 0)

        for sid, svc in self.gen_doc["services"].items():
            self.assertEqual(len(svc["dimensions"]), 11, msg=f"{sid} missing dimensions")
            for dkey, cell in svc["dimensions"].items():
                for attr in REQUIRED_CELL_ATTRIBUTES:
                    self.assertIn(attr, cell, msg=f"{sid}.{dkey} missing {attr}")
                self.assertIn("verification_status", cell)
                self.assertIn(cell["verification_status"]["display_state"], VALID_DISPLAY_STATES)

    def test_detects_single_char_hash_tampering(self) -> None:
        tampered = copy.deepcopy(self.gen_doc)
        cell = tampered["services"]["dayservice"]["dimensions"]["manager"]
        first_nid = cell["evidence_node_ids"][0]
        orig_hash = cell["source_hashes"][first_nid]
        flipped = ("0" if orig_hash[0] != "0" else "1") + orig_hash[1:]
        cell["source_hashes"][first_nid] = flipped

        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(tampered, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(any("stale source_hash" in e for e in errors), msg=f"Expected stale hash error, got: {errors}")

    def test_rejects_quarantined_mesh_id_and_text_injection(self) -> None:
        q_ids, q_lines = _load_quarantined_signatures(ROOT)
        self.assertGreaterEqual(len(q_ids), 1)
        self.assertGreaterEqual(len(q_lines), 1)
        sample_qid = sorted(q_ids)[0]
        sample_qline = sorted(q_lines)[0]

        # 1. Inject quarantined ID
        tampered_id = copy.deepcopy(self.gen_doc)
        tampered_id["services"]["dayservice"]["dimensions"]["manager"]["evidence_node_ids"].append(sample_qid)
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(tampered_id, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(
                any("quarantined" in e.lower() or "mesh-" in e for e in errors),
                msg=f"Expected quarantine ID rejection, got: {errors}",
            )

        # 2. Inject quarantined distinctive text
        tampered_txt = copy.deepcopy(self.gen_doc)
        tampered_txt["services"]["dayservice"]["dimensions"]["manager"]["summary"] += " " + sample_qline
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(tampered_txt, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(
                any("quarantined distinctive text" in e for e in errors),
                msg=f"Expected quarantine text rejection, got: {errors}",
            )

    def test_rejects_unlawful_status_promotions(self) -> None:
        # 1. HUMAN_VERIFIED when human_verified_layers == 0
        t_human = copy.deepcopy(self.gen_doc)
        t_human["services"]["dayservice"]["dimensions"]["manager"]["verification_status"]["display_state"] = "HUMAN_VERIFIED"
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(t_human, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(
                any("HUMAN_VERIFIED" in e for e in errors),
                msg=f"Expected HUMAN_VERIFIED rejection, got: {errors}",
            )

        # 2. CURRENTNESS_VERIFIED on dayservice.fees where remuneration_notification.currentness == PARTIAL
        t_curr = copy.deepcopy(self.gen_doc)
        t_curr["services"]["dayservice"]["dimensions"]["fees"]["verification_status"]["display_state"] = "CURRENTNESS_VERIFIED"
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(t_curr, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(
                any("currentness=" in e for e in errors),
                msg=f"Expected currentness promotion rejection, got: {errors}",
            )

        # 3. Uncertain wording cell promoted to CURRENTNESS_VERIFIED
        t_unc = copy.deepcopy(self.gen_doc)
        t_unc["services"]["homebath"]["dimensions"]["manager"]["verification_status"]["display_state"] = "CURRENTNESS_VERIFIED"
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "service-comparison.generated.json"
            p.write_text(json.dumps(t_unc, ensure_ascii=False), encoding="utf-8")
            errors = validate_compare_matrix(ROOT, generated_path=p)
            self.assertTrue(
                any("uncertain wording" in e for e in errors),
                msg=f"Expected uncertain wording promotion rejection, got: {errors}",
            )

    def test_fees_not_hardcoded_and_mechanically_derived(self) -> None:
        builder_src = (SCRIPTS_DIR / "build_compare_matrix.py").read_text(encoding="utf-8")
        self.assertNotIn('"dayservice"', builder_src, msg="build_compare_matrix.py must not hardcode dayservice")
        self.assertNotIn("'dayservice'", builder_src, msg="build_compare_matrix.py must not hardcode dayservice")

        # All 17 services must have fees cells with real delegated remuneration evidence nodes
        for sid, svc in self.gen_doc["services"].items():
            fees_cell = svc["dimensions"]["fees"]
            self.assertGreater(len(fees_cell["evidence_node_ids"]), 0, msg=f"{sid}.fees missing evidence nodes")
            self.assertEqual(set(fees_cell["evidence_node_ids"]), set(fees_cell["source_hashes"].keys()))

        # dayservice is MACHINE_VERIFIED (from coverage matrix), others NOT_INGESTED
        self.assertEqual(
            self.gen_doc["services"]["dayservice"]["dimensions"]["fees"]["verification_status"]["display_state"],
            "MACHINE_VERIFIED",
        )
        self.assertEqual(
            self.gen_doc["services"]["homevisit"]["dimensions"]["fees"]["verification_status"]["display_state"],
            "NOT_INGESTED",
        )

        # Dynamic classifier promotes any service when coverage matrix reaches PASS/PASS
        node_index = load_canonical_node_index(ROOT)
        sample_nid = "notice95.item.1"
        sample_sha = node_index[sample_nid]["sha256"]
        synthetic_cov = {
            "homevisit": {
                "remuneration_notification": {
                    "ingestion": {"state": "INGESTED"},
                    "item_body_verification": {"state": "PASS"},
                    "currentness": {"state": "PASS"},
                    "human_review": {"state": "NOT_REVIEWED"},
                },
                "delegated_remuneration_criteria": {
                    "ingestion": {"state": "INGESTED"},
                    "item_body_verification": {"state": "PASS"},
                    "currentness": {"state": "PASS"},
                    "human_review": {"state": "NOT_REVIEWED"},
                },
                "fee_calculation_guidance": {
                    "ingestion": {"state": "INGESTED"},
                    "item_body_verification": {"state": "PASS"},
                    "currentness": {"state": "PASS"},
                    "human_review": {"state": "NOT_REVIEWED"},
                },
            }
        }
        vstatus = classify_cell_verification(
            service_id="homevisit",
            summary="報酬告示：確認済 / 別告示（大臣基準）：確認済 / 算定上の留意事項：確認済",
            source_origin="CANONICAL_NODE_DERIVED",
            not_comparable_reason=None,
            legal_basis=[{"source_id": "remuneration-notification", "citation": "test", "layer": "remuneration_notification"}],
            evidence_node_ids=[sample_nid],
            source_hashes={sample_nid: sample_sha},
            required_layers=["remuneration_notification", "delegated_remuneration_criteria"],
            missing_if_layers_not_established=["remuneration_notification", "fee_calculation_guidance"],
            node_index=node_index,
            coverage_map=synthetic_cov,
            allowlist_cells={("homevisit", "delegated_remuneration_criteria")},
            human_verified_layers_total=0,
        )
        self.assertEqual(vstatus["display_state"], "CURRENTNESS_VERIFIED")

    def test_in_memory_build_matches_committed_artifact(self) -> None:
        rebuilt = build_compare_matrix_data(ROOT)
        self.assertEqual(rebuilt, self.gen_doc)


if __name__ == "__main__":
    unittest.main()
