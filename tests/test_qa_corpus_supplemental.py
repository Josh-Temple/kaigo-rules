from __future__ import annotations

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class QaCorpusSupplementalTest(unittest.TestCase):
    def test_supplemental_corpus_integrity_and_supersession_refs(self):
        base = json.loads((ROOT / "data/qa-corpus.json").read_text(encoding="utf-8"))
        base_meta = json.loads((ROOT / "data/qa-corpus-meta.json").read_text(encoding="utf-8"))
        supp = json.loads((ROOT / "data/qa-corpus-supplemental.json").read_text(encoding="utf-8"))
        supp_meta = json.loads((ROOT / "data/qa-corpus-supplemental-meta.json").read_text(encoding="utf-8"))

        self.assertEqual(len(supp), supp_meta["rows_included"])
        self.assertGreaterEqual(len(supp), 19)

        base_ids = {row["id"] for row in base}
        valid_codes = set(base_meta["scope_by_code"].keys())
        seen = set()

        for row in supp:
            rid = row["id"]
            self.assertRegex(rid, r"^qa\.mhlw\.supp\.[0-9a-f]{20}$")
            self.assertNotIn(rid, seen)
            self.assertNotIn(rid, base_ids)
            seen.add(rid)

            self.assertIn(row["service_code"], valid_codes)
            self.assertTrue(row["question"].strip())
            self.assertTrue(row["answer"].strip())
            self.assertTrue(row["official_pdf_url"].startswith("https://www.mhlw.go.jp/content/"))
            self.assertRegex(row["official_pdf_sha256"], r"^[0-9a-f]{64}$")

            for field in ("question", "answer", "topic", "issued_source"):
                val = row.get(field) or ""
                self.assertNotIn("\ufffd", val)

            for ref in row.get("supersedes_qa_ids", []) + row.get("amends_qa_ids", []):
                self.assertIn(ref, base_ids, f"missing base QA ref {ref}")


if __name__ == "__main__":
    unittest.main()
