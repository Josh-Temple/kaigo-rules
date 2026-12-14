"""Test the Pages deployment's public-facing text transformation."""
import tempfile
import unittest
from pathlib import Path

from scripts.finalize_github_pages_site import (
    DEFAULT_CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN,
    apply_public_site_branding,
    attach_cloudflare_web_analytics,
)
from scripts.inject_cloudflare_web_analytics import BEACON_URL


NOTICE = ("試験公開版です。最新の基準・ローカルルール・届出様式は、"
          "必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。")
PILOT = ('<div class="pilot-banner"><strong>Kaigo Rules 試験公開版</strong>'
         '<p>現在の本番とは別の試作品です。法令の現行性・適用条件・自治体の基準を必ず原典で確認してください。'
         'この試作品では印刷・対話操作やサイト内リンクの一部が本番と異なる場合があります。</p></div>')


def page(title, body):
    return (f'<html><head><meta name="robots" content="noindex"><title>{title}</title></head>'
            f'<body><aside><strong>Kaigo Rules 試験公開版</strong>：{NOTICE}</aside>{body}</body></html>')


def run_transformation(root, count):
    apply_public_site_branding(root, count)


class FormalSiteDisplayTest(unittest.TestCase):
    def make_fixture(self, root):
        pages = {
            "index.html": page("サービス別手引 — 静的移行検証", PILOT + '<a href="./databases/search/index.html">制度DB横断検索を試す</a>'),
            "databases/search/index.html": page("制度DB検索・非公開の移行検証", '<strong>検索の移行検証用・公開不可</strong><p>検索対象には現行性や人手確認が未完了の資料があります。リンク先は現行サイトです。制度の適用は原典で確認してください。</p>'),
            "databases/search/qa.html": page("国Q&A検索・非公開の移行検証", '<strong>国Q&A検索の移行検証用・公開不可</strong><p>発出当時の回答を含みます。現在の取扱いは未確認のものがあるため、判断前に最新の国の資料を確認してください。</p>'),
        }
        for name, content in pages.items():
            path = root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
        return pages

    def test_public_text_changes_keep_warnings_and_navigation(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            pages = self.make_fixture(root)
            run_transformation(root, len(pages))
            contents = {name: (root / name).read_text(encoding="utf-8") for name in pages}
            for content in contents.values():
                self.assertIn('name="robots" content="noindex', content)
                self.assertIn("最新の基準・ローカルルール・届出様式は、必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。", content)
                self.assertNotIn("一般公開していません", content)
                self.assertNotIn("現在の本番とは別の試作品です。", content)
                self.assertIn("介護のきまり事典", content)
                self.assertNotIn("Kaigo Rules", content)
            self.assertIn('href="./databases/search/index.html"', contents["index.html"])
            self.assertIn("検索対象には現行性や人手確認が未完了", contents["databases/search/index.html"])
            self.assertIn("現在の取扱いは未確認", contents["databases/search/qa.html"])
            self.assertNotIn("公開不可", contents["databases/search/qa.html"])

    def test_missing_search_notice_stops_deployment(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            pages = self.make_fixture(root)
            search = root / "databases/search/index.html"
            search.write_text(search.read_text().replace("検索の移行検証用・公開不可", "予期しない表示"))
            with self.assertRaisesRegex(RuntimeError, "Unexpected database search copy"):
                run_transformation(root, len(pages))


    def test_cloudflare_web_analytics_attachment_preserves_noindex_and_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            pages = self.make_fixture(root)
            run_transformation(root, len(pages))
            summary = attach_cloudflare_web_analytics(root)
            self.assertEqual(summary["html_pages"], len(pages))
            self.assertEqual(summary["inserted"], len(pages))
            for name in pages:
                content = (root / name).read_text(encoding="utf-8")
                self.assertEqual(content.count(BEACON_URL), 1)
                self.assertIn(DEFAULT_CLOUDFLARE_WEB_ANALYTICS_SITE_TOKEN, content)
                self.assertIn('name="robots" content="noindex', content)
            with self.assertRaises(ValueError):
                attach_cloudflare_web_analytics(root, token="invalid")

if __name__ == "__main__":
    unittest.main()
