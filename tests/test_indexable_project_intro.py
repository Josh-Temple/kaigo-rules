import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from xml.etree import ElementTree

from scripts.finalize_github_pages_site import INTRO_PATH, INTRO_URL, write_indexable_intro


class HeadPolicy(HTMLParser):
    def __init__(self):
        super().__init__()
        self.robots = []
        self.canonical = []
        self.links = []
        self.script_count = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "meta" and a.get("name") in {"robots", "googlebot"}:
            self.robots.append(a.get("content"))
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical.append(a.get("href"))
        elif tag == "a":
            self.links.append(a.get("href"))
        elif tag == "script":
            self.script_count += 1


class IntroIndexingTest(unittest.TestCase):
    def test_only_intro_added_to_index_scope(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            assets = [root / "index.html", root / "databases" / "search" / "index.html",
                      root / "handbook" / "sample" / "index.html", root / "robots.txt"]
            for p in assets:
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text("User-agent: *\nDisallow: /\n" if p.suffix == ".txt"
                             else '<meta name="robots" content="noindex,nofollow,noarchive">')
            before = {p: p.read_bytes() for p in assets}
            write_indexable_intro(root)
            self.assertEqual({p: p.read_bytes() for p in assets}, before)
            head = HeadPolicy()
            head.feed((root / INTRO_PATH).read_text())
            self.assertEqual(head.robots, ["index,follow"])
            self.assertEqual(head.canonical, [INTRO_URL])
            self.assertEqual(head.links, ["index.html"])
            self.assertEqual(head.script_count, 0)
            namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            self.assertEqual([n.text for n in ElementTree.parse(root / "sitemap.xml")
                              .findall("s:url/s:loc", namespace)], [INTRO_URL])

    def test_does_not_overwrite_existing_input(self):
        for name in (INTRO_PATH, "sitemap.xml"):
            with self.subTest(name=name), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                existing = root / name
                existing.write_text("existing")
                with self.assertRaisesRegex(RuntimeError, "Unexpected existing"):
                    write_indexable_intro(root)
                self.assertEqual(existing.read_text(), "existing")
                self.assertEqual(list(root.iterdir()), [existing])
