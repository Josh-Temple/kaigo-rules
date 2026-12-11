"""Unit tests for the final three staffing reader enhancement modules (39/39 coverage)."""
import hashlib
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import homecaremanagement_staffing_reader as hcm
from scripts import preventive_homecaremanagement_staffing_reader as phcm
from scripts import preventive_small_scale_multifunctional_staffing_reader as pssm


def _make_page(reader_mod, version):
    sources = {}
    chunks = [reader_mod.INSERT_AFTER]
    for number, (label, anchor, _) in reader_mod.SOURCES.items():
        original = f'{number}の条文本文'
        sources[number] = (label, anchor, hashlib.sha256(original.encode()).hexdigest())
        chunks.append(
            f'<details class="handbook-source"><summary><span class="handbook-source-label">{number}</span>'
            f'<span>{label}</span></summary><p>収載資料の版・施行日：{version}</p>'
            f'<p class="handbook-original">{original}</p></details>'
        )
    return ''.join(chunks), sources


class RemainingThreeStaffingReadersTest(unittest.TestCase):
    def test_homecaremanagement_overview_and_guards(self):
        html, sources = _make_page(hcm, '2025-04-01')
        with patch.object(hcm, 'SOURCES', sources):
            out, count = hcm.add_homecaremanagement_staffing_overview(html, hcm.PAGE)
            self.assertEqual(count, 1)
            self.assertIn('id="homecaremanagement-staff-roles"', out)
            self.assertIn('id="homecaremanagement-staff-article85"', out)
            self.assertIn('医師または歯科医師', out)
            self.assertIn('薬局である事業所', out)
            self.assertIn('基準第85条第2項へ', out)
            self.assertEqual(
                hcm.add_homecaremanagement_staffing_overview(html, Path('handbook/other/staffing.html')),
                (html, 0),
            )
            with self.assertRaisesRegex(RuntimeError, 'source changed'):
                hcm.add_homecaremanagement_staffing_overview(html.replace('第八十五条の条文本文', '改変'), hcm.PAGE)
            with self.assertRaisesRegex(RuntimeError, 'source changed'):
                hcm.add_homecaremanagement_staffing_overview(html.replace('2025-04-01', '2026-04-01', 1), hcm.PAGE)

    def test_preventive_homecaremanagement_overview_and_guards(self):
        html, sources = _make_page(phcm, '2025-04-01')
        with patch.object(phcm, 'SOURCES', sources):
            out, count = phcm.add_preventive_homecaremanagement_staffing_overview(html, phcm.PAGE)
            self.assertEqual(count, 1)
            self.assertIn('id="preventive-homecaremanagement-staff-roles"', out)
            self.assertIn('id="preventive-homecaremanagement-staff-article88"', out)
            self.assertIn('基準第88条第2項へ', out)
            self.assertEqual(
                phcm.add_preventive_homecaremanagement_staffing_overview(html, Path('handbook/other/staffing.html')),
                (html, 0),
            )
            with self.assertRaisesRegex(RuntimeError, 'source changed'):
                phcm.add_preventive_homecaremanagement_staffing_overview(
                    html.replace('第八十八条の条文本文', '改変'), phcm.PAGE
                )

    def test_preventive_small_scale_multifunctional_overview_and_guards(self):
        html, sources = _make_page(pssm, '2024-04-01')
        with patch.object(pssm, 'SOURCES', sources):
            out, count = pssm.add_preventive_small_scale_multifunctional_staffing_overview(html, pssm.PAGE)
            self.assertEqual(count, 1)
            self.assertIn('id="preventive-small-scale-staff-roles"', out)
            self.assertIn('id="preventive-small-scale-staff-article44"', out)
            self.assertIn('id="preventive-small-scale-staff-article45"', out)
            self.assertIn('id="preventive-small-scale-staff-article46"', out)
            self.assertIn('介護支援専門員', out)
            self.assertIn('基準第44条第13項へ', out)
            self.assertEqual(
                pssm.add_preventive_small_scale_multifunctional_staffing_overview(html, Path('handbook/other/staffing.html')),
                (html, 0),
            )
            with self.assertRaisesRegex(RuntimeError, 'source changed'):
                pssm.add_preventive_small_scale_multifunctional_staffing_overview(
                    html.replace('第四十五条の条文本文', '改変'), pssm.PAGE
                )
            with self.assertRaisesRegex(RuntimeError, 'source changed'):
                pssm.add_preventive_small_scale_multifunctional_staffing_overview(
                    html.replace('2024-04-01', '2025-04-01', 1), pssm.PAGE
                )


if __name__ == '__main__':
    unittest.main()
