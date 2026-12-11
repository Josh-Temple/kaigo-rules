"""Reader guidance for staffing in preventive home-based medical management guidance (介護予防居宅療養管理指導)."""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

PAGE = Path('handbook/preventive-homecaremanagement/staffing.html')
INSERT_AFTER = ('<p class="handbook-quick-link"><a href="#handbook-sources-staffing">'
                'この章の関連資料へ移動 ↓</a></p>')
# Bind each explanation to the 2025-04-01 source extract that will be displayed.
SOURCES = {
    '第八十八条': (
        '条文',
        'preventive-homecaremanagement-staff-article88',
        '1ff7f997539994b25a270fb661975a35b72a678af6f17d4ab097589f88d9dd8c',
    ),
}

OVERVIEW = '''<section class="handbook-role" aria-labelledby="preventive-homecaremanagement-staff-roles">
<h3 id="preventive-homecaremanagement-staff-roles">事業所区分ごとの配置基準</h3>
<p class="handbook-working-note">国の基準省令の2025年4月1日施行版をもとに、介護予防居宅療養管理指導の配置を整理しています。後の改正、指定権者の条例・取扱いと個別の適用を確認してください。</p>
<nav aria-label="事業所区分ごとの配置基準"><ul>
<li><a href="#preventive-homecaremanagement-staff-hospital">病院・診療所である事業所</a></li>
<li><a href="#preventive-homecaremanagement-staff-pharmacy">薬局である事業所</a></li>
<li><a href="#preventive-homecaremanagement-staff-integrated">居宅療養管理指導と一体的に運営する場合</a></li>
</ul></nav>
<section class="handbook-role"><h4 id="preventive-homecaremanagement-staff-hospital">病院・診療所である事業所</h4>
<p>医師または歯科医師、ならびに薬剤師・歯科衛生士・管理栄養士について、提供する指定介護予防居宅療養管理指導の内容に応じた適当数を置きます。<a href="#preventive-homecaremanagement-staff-article88">基準第88条第1項第1号へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-homecaremanagement-staff-pharmacy">薬局である事業所</h4>
<p>薬剤師について、提供する指定介護予防居宅療養管理指導の内容に応じた適当数を置きます。<a href="#preventive-homecaremanagement-staff-article88">基準第88条第1項第2号へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-homecaremanagement-staff-integrated">居宅療養管理指導と一体的に運営する場合</h4>
<p>指定居宅療養管理指導の指定を併せて受け、同じ事業所で一体的に運営している場合は、介護側の第85条第1項の人員基準を満たすことで、介護予防側の第88条第1項の人員基準を満たしているとみなせる規定があります。指定区分と運営実態は原典と指定権者に確認してください。<a href="#preventive-homecaremanagement-staff-article88">基準第88条第2項へ</a></p></section>
<p><a href="https://www.mhlw.go.jp/web/t_doc?dataId=82aa7859&amp;dataType=0&amp;pageNo=1">国の基準省令を開く</a></p>
</section>'''


def add_preventive_homecaremanagement_staffing_overview(content: str, path: Path) -> tuple[str, int]:
    if path != PAGE:
        return content, 0
    if content.count(INSERT_AFTER) != 1 or 'id="preventive-homecaremanagement-staff-roles"' in content:
        raise RuntimeError('Unexpected preventive homecaremanagement staffing structure')
    for number, (label, anchor, expected_hash) in SOURCES.items():
        start = ('<details class="handbook-source"><summary><span class="handbook-source-label">'
                 + number + '</span><span>' + label + '</span></summary>')
        if content.count(start) != 1:
            raise RuntimeError('Missing or duplicate preventive homecaremanagement staffing source: ' + number)
        pos = content.index(start)
        end = content.find('</details>', pos)
        if end < 0:
            raise RuntimeError('Unclosed preventive homecaremanagement staffing source: ' + number)
        record = content[pos:end]
        original = re.findall(r'<p class="handbook-original">(.*?)</p>', record, flags=re.DOTALL)
        if (len(original) != 1 or '収載資料の版・施行日：2025-04-01' not in record or
                hashlib.sha256(original[0].encode('utf-8')).hexdigest() != expected_hash):
            raise RuntimeError('Preventive homecaremanagement staffing source changed; review before publication: ' + number)
        content = content.replace(start, start.replace('<summary>', f'<summary id="{anchor}">', 1), 1)
    return content.replace(INSERT_AFTER, INSERT_AFTER + OVERVIEW, 1), 1
