"""Regression tests for GitHub Pages UX, CSS coverage, performance, and SEO helpers."""
import gzip
import json
import re
import tempfile
import unittest
from pathlib import Path

from scripts import build_github_pages_handbook_pilot as handbook_pilot
from scripts import build_github_pages_integrated_pilot as integrated_pilot
from scripts import finalize_github_pages_site as finalize_site
from scripts import prepare_github_pages_beta as beta_prep


class GitHubPagesUxAndPerfTest(unittest.TestCase):
    def test_styles_cover_navigation_checklist_and_unified_shell(self):
        css = handbook_pilot.STYLES
        required_selectors = (
            ".site-header",
            ".site-nav",
            ".site-footer-caution",
            ".site-footer",
            ".handbook-breadcrumb",
            ".handbook-topic-navigation",
            ".handbook-inline-links",
            ".handbook-chapter-sequence",
            ".dayservice-qa",
            ".foundation-list",
            ".foundation-row",
            ".home-footer-links",
            ".service-badge",
            '[class*="handbook-checklist-module"]',
        )
        for selector in required_selectors:
            self.assertIn(selector, css, f"Missing CSS rule for {selector}")

    def test_search_style_matches_unified_shell(self):
        db_css = (Path(__file__).resolve().parents[1] / "experiments/github-pages-db/style.css").read_text(encoding="utf-8")
        for token in (".site-header", ".site-nav", ".site-footer-caution", ".site-footer", "max-width: 1050px", ".legal-row"):
            self.assertIn(token, db_css)

    def test_prepare_beta_adds_class_based_header_nav_only_for_existing_targets(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / "index.html").write_text(
                '<html><head><meta name="robots" content="noindex"></head><body><main>home</main></body></html>',
                encoding="utf-8",
            )
            (root / "legislation").mkdir()
            (root / "legislation/index.html").write_text(
                '<html><head><meta name="robots" content="noindex"></head><body><main>law</main></body></html>',
                encoding="utf-8",
            )
            for i in range(8998):
                (root / f"p{i}.html").write_text(
                    '<html><head><meta name="robots" content="noindex"></head><body><main>x</main></body></html>',
                    encoding="utf-8",
                )
            beta_prep.prepare(root)
            home = (root / "index.html").read_text(encoding="utf-8")
            leg = (root / "legislation/index.html").read_text(encoding="utf-8")
            self.assertIn('class="site-header"', home)
            self.assertIn('class="site-nav"', home)
            self.assertIn('class="site-footer"', home)
            self.assertIn('class="site-footer-caution"', home)
            self.assertNotIn('class="site-caution"', home)
            self.assertIn('href="./legislation/index.html"', home)
            self.assertIn('href="../index.html"', leg)
            self.assertNotIn('href="./start/index.html"', home)

    def test_integrate_creates_databases_index_and_links_legislation(self):
        with tempfile.TemporaryDirectory() as td:
            base = Path(td)
            out, search = base / "handbook", base / "search"
            (out / "handbook").mkdir(parents=True)
            (out / "legislation").mkdir(parents=True)
            search.mkdir()
            (out / "index.html").write_text('<article><h1>手引</h1><!-- search-links --></article>', encoding="utf-8")
            (out / "legislation/index.html").write_text('<html><body>law</body></html>', encoding="utf-8")
            for name in integrated_pilot.STATIC_FILES:
                (search / name).write_text("", encoding="utf-8")
            (search / "index.html").write_text("<main><h1>検索</h1></main>", encoding="utf-8")
            (search / "qa.html").write_text("<main><h1>Q&A</h1></main>", encoding="utf-8")
            (search / "services.json").write_text(
                json.dumps([{"id": "dayservice", "label": "通所介護", "file": "service-dayservice.json"}]),
                encoding="utf-8",
            )
            (search / "qa-options.json").write_text("[]", encoding="utf-8")
            core_groups = {g: [] for g in integrated_pilot.CORE_GROUPS}
            (search / "core.json").write_text(json.dumps(core_groups), encoding="utf-8")
            (search / "core.json.gz").write_bytes(gzip.compress((search / "core.json").read_bytes(), mtime=0))
            (search / "qa.json").write_text(json.dumps({"qa": []}), encoding="utf-8")
            (search / "qa.json.gz").write_bytes(gzip.compress((search / "qa.json").read_bytes(), mtime=0))
            (search / "service-dayservice.json").write_text(json.dumps({g: [] for g in integrated_pilot.GROUPS}), encoding="utf-8")

            integrated_pilot.integrate(out, search)
            db_index = out / "databases/index.html"
            self.assertTrue(db_index.is_file())
            db_html = db_index.read_text(encoding="utf-8")
            self.assertIn('name="robots" content="noindex', db_html)
            self.assertIn('./search/index.html', db_html)
            self.assertIn('./search/qa.html', db_html)
            self.assertIn('../legislation/index.html', db_html)
            home_html = (out / "index.html").read_text(encoding="utf-8")
            self.assertIn('./legislation/index.html', home_html)

    def test_robots_and_sitemap_helpers(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / "index.html").write_text("<html></html>", encoding="utf-8")
            (root / "start").mkdir()
            (root / "start/index.html").write_text("<html></html>", encoding="utf-8")
            robots = finalize_site.write_robots_txt(root, allow_indexing=False)
            self.assertEqual(robots.read_text(encoding="utf-8"), "User-agent: *\nDisallow: /\n")
            sitemap = finalize_site.write_sitemap_xml(root, "https://josh-temple.github.io/kaigo-rules")
            xml = sitemap.read_text(encoding="utf-8")
            self.assertIn("<loc>https://josh-temple.github.io/kaigo-rules/index.html</loc>", xml)
            self.assertIn("<loc>https://josh-temple.github.io/kaigo-rules/start/index.html</loc>", xml)


if __name__ == "__main__":
    unittest.main()
