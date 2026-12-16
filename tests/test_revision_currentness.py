#!/usr/bin/env python3
"""Acceptance and Python/JS parity tests for revision currentness classification."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT / "scripts") not in sys.path:
    sys.path.insert(0, str(REPO_ROOT / "scripts"))

import revision_currentness as rc  # noqa: E402

AS_OF_DEFAULT = "2026-12-16"

RAW_DEV_ID_RE = re.compile(
    r"\b(?:mhlw-|fee\.dayservice\.|fee-guidance\.dayservice\.|notice\.dayservice\.|rouki25\.)"
)


def _make_meta(
    *,
    eff_from: str | None = "2018-04-01",
    eff_to: str | None = None,
    trans_from: str | None = None,
    trans_to: str | None = None,
    is_transition_only: bool = False,
    repealed_on: str | None = None,
    superseded_by: list[str] | None = None,
    superseded_on: str | None = None,
    verification_state: str = "VERIFIED_CURRENT",
    verified_current: bool = True,
    checked_at: str | None = "2026-12-01",
) -> dict:
    return {
        "service_scopes": ["通所介護"],
        "effective_period": {"from": eff_from, "to": eff_to},
        "transition_period": {
            "from": trans_from,
            "to": trans_to,
            "is_transition_only": is_transition_only,
        },
        "lifecycle": {
            "repealed_on": repealed_on,
            "superseded_by": superseded_by if superseded_by is not None else [],
            "superseded_on": superseded_on,
        },
        "currentness_evidence": {
            "verification_state": verification_state,
            "verified_current": verified_current,
            "automatic_promotion_allowed": False,
            "basis_source_ids": ["test-source"],
            "checked_at": checked_at,
            "note": "test fixture",
        },
    }


def _run_js_batch(cases: list[dict]) -> list[dict]:
    js_src = rc.render_client_currentness_js()
    with tempfile.TemporaryDirectory() as tmpdir:
        mod_path = Path(tmpdir) / "rev_currentness.js"
        runner_path = Path(tmpdir) / "runner.js"
        mod_path.write_text(js_src, encoding="utf-8")
        runner_path.write_text(
            "const mod = require('./rev_currentness.js');\n"
            "const fs = require('fs');\n"
            "const input = JSON.parse(fs.readFileSync(0, 'utf8'));\n"
            "const out = input.map(c => mod.classifyRevisionProvision(c.event, c.meta, c.as_of_date));\n"
            "process.stdout.write(JSON.stringify(out));\n",
            encoding="utf-8",
        )
        proc = subprocess.run(
            ["node", str(runner_path)],
            input=json.dumps(cases, ensure_ascii=False),
            text=True,
            capture_output=True,
            check=True,
        )
        return json.loads(proc.stdout)


class TestRevisionCurrentness(unittest.TestCase):
    # Case 1: 2024年以前施行で現行有効 (verified_current=True -> current_verified, False -> current_unverified)
    def test_case_1_pre_2024_enacted_current_verified_and_unverified(self) -> None:
        event = {"id": "test.pre2024", "effective_from": "2018-04-01", "operation": "replace_fragment", "summary": "テスト"}

        meta_verified = _make_meta(
            eff_from="2018-04-01",
            verification_state="VERIFIED_CURRENT",
            verified_current=True,
            checked_at="2026-12-01",
        )
        res_v = rc.classify_revision_provision(event, meta_verified, AS_OF_DEFAULT)
        self.assertEqual(res_v["event_timing"], "enacted_past")
        self.assertEqual(res_v["event_timing_label"], "施行済")
        self.assertEqual(res_v["provision_status"], "current_verified")
        self.assertEqual(res_v["provision_status_label"], "現行有効（確認済）")
        self.assertEqual(res_v["status_group"], "current")
        self.assertIsNone(res_v["stale_warning"])

        meta_unverified = _make_meta(
            eff_from="2018-04-01",
            verification_state="HOLD",
            verified_current=False,
            checked_at="2026-10-03",
        )
        res_u = rc.classify_revision_provision(event, meta_unverified, AS_OF_DEFAULT)
        self.assertEqual(res_u["event_timing"], "enacted_past")
        self.assertEqual(res_u["provision_status"], "current_unverified")
        self.assertEqual(res_u["provision_status_label"], "現行性未確認")
        self.assertEqual(res_u["status_group"], "unverified")
        self.assertIsNotNone(res_u["stale_warning"])

        # Fail-closed even when meta is None
        res_none = rc.classify_revision_provision(event, None, AS_OF_DEFAULT)
        self.assertEqual(res_none["provision_status"], "current_unverified")
        self.assertEqual(res_none["status_group"], "unverified")

        # Fail-closed when verification_state is HOLD even if verified_current=True
        meta_conflict = _make_meta(
            eff_from="2018-04-01",
            verification_state="HOLD",
            verified_current=True,
            checked_at="2026-12-01",
        )
        res_c = rc.classify_revision_provision(event, meta_conflict, AS_OF_DEFAULT)
        self.assertEqual(res_c["provision_status"], "current_unverified")

    # Case 2: 適用終了日あり（期限満了 -> ended）
    def test_case_2_effective_to_expired_ended(self) -> None:
        event = {
            "id": "test.ended",
            "effective_from": "2024-04-01",
            "effective_to": "2026-03-31",
            "operation": "insert",
            "summary": "期限付き規定",
        }
        meta = _make_meta(eff_from="2024-04-01", eff_to="2026-03-31", verified_current=True)
        res = rc.classify_revision_provision(event, meta, AS_OF_DEFAULT)
        self.assertEqual(res["event_timing"], "enacted_past")
        self.assertEqual(res["provision_status"], "ended")
        self.assertEqual(res["provision_status_label"], "適用期間終了")
        self.assertEqual(res["status_group"], "past")

    # Case 3: 廃止（repealed_on <= as_of_date -> repealed）
    def test_case_3_repealed(self) -> None:
        event = {"id": "test.repealed", "effective_from": "2021-04-01", "operation": "insert", "summary": "廃止テスト"}
        meta = _make_meta(eff_from="2021-04-01", repealed_on="2026-06-01", verified_current=True)

        res_after = rc.classify_revision_provision(event, meta, "2026-06-01")
        self.assertEqual(res_after["event_timing"], "enacted_past")
        self.assertEqual(res_after["provision_status"], "repealed")
        self.assertEqual(res_after["provision_status_label"], "廃止済")
        self.assertEqual(res_after["status_group"], "past")

        res_before = rc.classify_revision_provision(event, meta, "2026-05-31")
        self.assertEqual(res_before["provision_status"], "current_verified")

    # Case 4: 後続改正による置換（superseded_by + superseded_on <= as_of_date -> superseded）
    def test_case_4_superseded(self) -> None:
        event = {"id": "test.superseded", "effective_from": "2018-04-01", "operation": "replace_fragment", "summary": "置換テスト"}
        meta = _make_meta(
            eff_from="2018-04-01",
            superseded_by=["test.successor"],
            superseded_on="2021-04-01",
            verified_current=True,
        )

        res_after = rc.classify_revision_provision(event, meta, "2021-04-01")
        self.assertEqual(res_after["event_timing"], "enacted_past")
        self.assertEqual(res_after["provision_status"], "superseded")
        self.assertEqual(res_after["provision_status_label"], "後続改正により置換済")
        self.assertEqual(res_after["status_group"], "past")

        res_before = rc.classify_revision_provision(event, meta, "2021-03-31")
        self.assertEqual(res_before["provision_status"], "current_verified")

    # Case 5: 将来適用（as_of_date < effective_from -> upcoming）
    def test_case_5_upcoming_future_effective(self) -> None:
        event = {"id": "test.upcoming", "effective_from": "2027-04-01", "operation": "modify", "summary": "将来改正"}
        meta = _make_meta(eff_from="2027-04-01", verified_current=True)
        res = rc.classify_revision_provision(event, meta, AS_OF_DEFAULT)
        self.assertEqual(res["event_timing"], "scheduled_future")
        self.assertEqual(res["event_timing_label"], "施行予定")
        self.assertEqual(res["provision_status"], "upcoming")
        self.assertEqual(res["provision_status_label"], "将来適用予定")
        self.assertEqual(res["status_group"], "upcoming")

    # Case 6: 経過措置の適用期間中（transition_active、終了済と誤表示されないこと）
    def test_case_6_transition_active(self) -> None:
        event = {
            "id": "test.trans.active",
            "effective_from": "2024-04-01",
            "effective_to": "2025-03-31",
            "operation": "temporary_transition",
            "summary": "経過措置テスト",
        }
        meta = _make_meta(
            eff_from="2024-04-01",
            eff_to="2025-03-31",
            trans_from="2024-04-01",
            trans_to="2025-03-31",
            is_transition_only=True,
            verification_state="UNVERIFIED",
            verified_current=False,
        )
        res = rc.classify_revision_provision(event, meta, "2025-01-15")
        self.assertEqual(res["event_timing"], "enacted_past")
        self.assertEqual(res["provision_status"], "transition_active")
        self.assertEqual(res["provision_status_label"], "経過措置中")
        self.assertEqual(res["status_group"], "transition")
        self.assertNotIn("終了", res["transition_text"])

    # Case 7: 経過措置終了後（transition_expired）
    def test_case_7_transition_expired(self) -> None:
        event = {
            "id": "test.trans.expired",
            "effective_from": "2024-04-01",
            "effective_to": "2025-03-31",
            "operation": "temporary_transition",
            "summary": "経過措置テスト",
        }
        meta = _make_meta(
            eff_from="2024-04-01",
            eff_to="2025-03-31",
            trans_from="2024-04-01",
            trans_to="2025-03-31",
            is_transition_only=True,
            verification_state="UNVERIFIED",
            verified_current=False,
        )
        res = rc.classify_revision_provision(event, meta, AS_OF_DEFAULT)
        self.assertEqual(res["event_timing"], "enacted_past")
        self.assertEqual(res["provision_status"], "transition_expired")
        self.assertEqual(res["provision_status_label"], "経過措置終了")
        self.assertEqual(res["status_group"], "past")
        self.assertIn("経過措置終了", res["transition_text"])

    # Case 8: 適用期間不明（timing_unknown + current_unverified）
    def test_case_8_unknown_effective_period(self) -> None:
        event = {"id": "test.unknown", "effective_from": "", "operation": "modify", "summary": "施行日不明"}
        meta = _make_meta(eff_from=None, eff_to=None, verified_current=True)
        res = rc.classify_revision_provision(event, meta, AS_OF_DEFAULT)
        self.assertEqual(res["event_timing"], "timing_unknown")
        self.assertEqual(res["event_timing_label"], "施行日不明")
        self.assertEqual(res["provision_status"], "current_unverified")
        self.assertEqual(res["provision_status_label"], "現行性未確認")
        self.assertEqual(res["status_group"], "unverified")
        self.assertEqual(res["reason_code"], "EFFECTIVE_PERIOD_UNKNOWN")

    # Case 9: 日付境界またぎ（開始日前日・当日、終了日当日・翌日の4時点遷移）
    def test_case_9_date_boundary_transitions(self) -> None:
        # (a) Transition-only provision: 2024-04-01 .. 2025-03-31
        trans_event = {
            "id": "test.boundary.trans",
            "effective_from": "2024-04-01",
            "effective_to": "2025-03-31",
            "operation": "temporary_transition",
            "summary": "境界テスト（経過措置）",
        }
        trans_meta = _make_meta(
            eff_from="2024-04-01",
            eff_to="2025-03-31",
            trans_from="2024-04-01",
            trans_to="2025-03-31",
            is_transition_only=True,
            verification_state="UNVERIFIED",
            verified_current=False,
        )
        expected_trans = [
            ("2024-03-31", "scheduled_future", "upcoming", "upcoming"),
            ("2024-04-01", "enacted_past", "transition_active", "transition"),
            ("2025-03-31", "enacted_past", "transition_active", "transition"),
            ("2025-04-01", "enacted_past", "transition_expired", "past"),
        ]
        for dt, exp_timing, exp_status, exp_group in expected_trans:
            r = rc.classify_revision_provision(trans_event, trans_meta, dt)
            self.assertEqual((r["event_timing"], r["provision_status"], r["status_group"]), (exp_timing, exp_status, exp_group), dt)

        # (b) Regular time-bounded provision: 2024-04-01 .. 2025-03-31
        reg_event = {
            "id": "test.boundary.reg",
            "effective_from": "2024-04-01",
            "effective_to": "2025-03-31",
            "operation": "modify",
            "summary": "境界テスト（通常規定）",
        }
        reg_meta = _make_meta(
            eff_from="2024-04-01",
            eff_to="2025-03-31",
            is_transition_only=False,
            verification_state="VERIFIED_CURRENT",
            verified_current=True,
        )
        expected_reg = [
            ("2024-03-31", "scheduled_future", "upcoming", "upcoming"),
            ("2024-04-01", "enacted_past", "current_verified", "current"),
            ("2025-03-31", "enacted_past", "current_verified", "current"),
            ("2025-04-01", "enacted_past", "ended", "past"),
        ]
        for dt, exp_timing, exp_status, exp_group in expected_reg:
            r = rc.classify_revision_provision(reg_event, reg_meta, dt)
            self.assertEqual((r["event_timing"], r["provision_status"], r["status_group"]), (exp_timing, exp_status, exp_group), dt)

    def test_real_dataset_metadata_integrity_and_fail_closed(self) -> None:
        report = rc.evaluate_all_revisions(REPO_ROOT, AS_OF_DEFAULT)
        self.assertEqual(report["total"], 26)

        metadata = rc.load_currentness_metadata(REPO_ROOT)
        events_meta = metadata.get("events", {})
        self.assertEqual(len(events_meta), 26)

        for item in report["items"]:
            eid = item["id"]
            self.assertIn(eid, events_meta)
            meta = item["meta"]
            self.assertIsNotNone(meta)
            evid = meta["currentness_evidence"]
            # Real dataset has zero human-verified currentness closures
            self.assertFalse(evid["verified_current"], f"{eid} must not be verified_current=True")
            self.assertFalse(evid["automatic_promotion_allowed"], f"{eid} must forbid automatic promotion")
            # Sanitized client payload must never leak raw developer IDs
            payload_json = json.dumps(item["client_payload"], ensure_ascii=False)
            self.assertIsNone(RAW_DEV_ID_RE.search(payload_json), f"Raw developer ID leaked in client_payload for {eid}")

        by_id = report["by_id"]
        self.assertEqual(by_id["rouki25.h30.dayservice.plan-record-reference"]["provision_status"], "superseded")
        self.assertEqual(by_id["fee-guidance.r6.dayservice.bcp-transition"]["provision_status"], "transition_expired")
        self.assertEqual(by_id["fee.r8.dayservice.structure-persistence"]["provision_status"], "non_normative_note")
        self.assertEqual(by_id["fee-guidance.r8.published-diff-no-dayservice-section"]["provision_status"], "non_normative_note")
        self.assertEqual(report["status_counts"]["current_verified"], 0)
        self.assertEqual(report["status_counts"]["current_unverified"], 22)
        self.assertEqual(report["status_counts"]["superseded"], 1)
        self.assertEqual(report["status_counts"]["transition_expired"], 1)
        self.assertEqual(report["status_counts"]["non_normative_note"], 2)

    def test_python_js_100_percent_parity_all_9_cases_and_26_real_events(self) -> None:
        parity_cases: list[dict] = [
            # Case 1a & 1b
            {
                "name": "case1_verified",
                "event": {"id": "c1a", "effective_from": "2018-04-01", "operation": "replace_fragment", "summary": "x"},
                "meta": _make_meta(eff_from="2018-04-01", verification_state="VERIFIED_CURRENT", verified_current=True, checked_at="2026-12-01"),
                "as_of_date": AS_OF_DEFAULT,
            },
            {
                "name": "case1_unverified",
                "event": {"id": "c1b", "effective_from": "2018-04-01", "operation": "replace_fragment", "summary": "x"},
                "meta": _make_meta(eff_from="2018-04-01", verification_state="HOLD", verified_current=False, checked_at="2026-10-03"),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 2
            {
                "name": "case2_ended",
                "event": {"id": "c2", "effective_from": "2024-04-01", "effective_to": "2026-03-31", "operation": "insert", "summary": "x"},
                "meta": _make_meta(eff_from="2024-04-01", eff_to="2026-03-31", verified_current=True),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 3
            {
                "name": "case3_repealed",
                "event": {"id": "c3", "effective_from": "2021-04-01", "operation": "insert", "summary": "x"},
                "meta": _make_meta(eff_from="2021-04-01", repealed_on="2026-06-01", verified_current=True),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 4
            {
                "name": "case4_superseded",
                "event": {"id": "c4", "effective_from": "2018-04-01", "operation": "replace_fragment", "summary": "x"},
                "meta": _make_meta(eff_from="2018-04-01", superseded_by=["later"], superseded_on="2021-04-01", verified_current=True),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 5
            {
                "name": "case5_upcoming",
                "event": {"id": "c5", "effective_from": "2027-04-01", "operation": "modify", "summary": "x"},
                "meta": _make_meta(eff_from="2027-04-01", verified_current=True),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 6
            {
                "name": "case6_transition_active",
                "event": {"id": "c6", "effective_from": "2024-04-01", "effective_to": "2025-03-31", "operation": "temporary_transition", "summary": "x"},
                "meta": _make_meta(eff_from="2024-04-01", eff_to="2025-03-31", trans_from="2024-04-01", trans_to="2025-03-31", is_transition_only=True, verification_state="UNVERIFIED", verified_current=False),
                "as_of_date": "2025-01-15",
            },
            # Case 7
            {
                "name": "case7_transition_expired",
                "event": {"id": "c7", "effective_from": "2024-04-01", "effective_to": "2025-03-31", "operation": "temporary_transition", "summary": "x"},
                "meta": _make_meta(eff_from="2024-04-01", eff_to="2025-03-31", trans_from="2024-04-01", trans_to="2025-03-31", is_transition_only=True, verification_state="UNVERIFIED", verified_current=False),
                "as_of_date": AS_OF_DEFAULT,
            },
            # Case 8
            {
                "name": "case8_unknown",
                "event": {"id": "c8", "effective_from": "", "operation": "modify", "summary": "x"},
                "meta": _make_meta(eff_from=None, eff_to=None, verified_current=True),
                "as_of_date": AS_OF_DEFAULT,
            },
        ]

        # Case 9: 4 boundary dates (both transition and regular)
        for dt in ("2024-03-31", "2024-04-01", "2025-03-31", "2025-04-01"):
            parity_cases.append(
                {
                    "name": f"case9_trans_{dt}",
                    "event": {"id": "c9t", "effective_from": "2024-04-01", "effective_to": "2025-03-31", "operation": "temporary_transition", "summary": "x"},
                    "meta": _make_meta(eff_from="2024-04-01", eff_to="2025-03-31", trans_from="2024-04-01", trans_to="2025-03-31", is_transition_only=True, verification_state="UNVERIFIED", verified_current=False),
                    "as_of_date": dt,
                }
            )
            parity_cases.append(
                {
                    "name": f"case9_reg_{dt}",
                    "event": {"id": "c9r", "effective_from": "2024-04-01", "effective_to": "2025-03-31", "operation": "modify", "summary": "x"},
                    "meta": _make_meta(eff_from="2024-04-01", eff_to="2025-03-31", is_transition_only=False, verification_state="VERIFIED_CURRENT", verified_current=True),
                    "as_of_date": dt,
                }
            )

        # All 26 real events (both raw meta and sanitized client_payload) across 2 dates
        report = rc.evaluate_all_revisions(REPO_ROOT, AS_OF_DEFAULT)
        for dt in (AS_OF_DEFAULT, "2025-03-31"):
            for item in report["items"]:
                parity_cases.append(
                    {
                        "name": f"real_raw_{item['id']}_{dt}",
                        "event": item["event"],
                        "meta": item["meta"],
                        "as_of_date": dt,
                    }
                )
                parity_cases.append(
                    {
                        "name": f"real_client_{item['id']}_{dt}",
                        "event": item["client_payload"]["event"],
                        "meta": item["client_payload"]["meta"],
                        "as_of_date": dt,
                    }
                )

        py_results = [
            rc.classify_revision_provision(c["event"], c["meta"], c["as_of_date"])
            for c in parity_cases
        ]
        js_results = _run_js_batch(parity_cases)

        self.assertEqual(len(py_results), len(js_results))
        for case, py_res, js_res in zip(parity_cases, py_results, js_results):
            self.assertEqual(py_res, js_res, f"Python/JS mismatch on {case['name']}")


if __name__ == "__main__":
    unittest.main()
