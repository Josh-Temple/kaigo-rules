"""Staffing guide for preventive small-scale multifunctional home care (介護予防小規模多機能型居宅介護)."""
from __future__ import annotations

import hashlib
import re
from pathlib import Path

PAGE = Path('handbook/preventive-small-scale-multifunctional/staffing.html')
INSERT_AFTER = ('<p class="handbook-quick-link"><a href="#handbook-sources-staffing">'
                'この章の関連資料へ移動 ↓</a></p>')
# Bind each explanation to the 2024-04-01 source extracts that will be displayed.
SOURCES = {
    '第四十四条': (
        '（従業者の員数等）',
        'preventive-small-scale-staff-article44',
        '7007c6954ba922d189176dc6ccb41b2a84516e849c6151ba54072ee8c735383a',
    ),
    '第四十五条': (
        '（管理者）',
        'preventive-small-scale-staff-article45',
        'ea5ce75565bb09f00f2c89bb83d0678ec0cd4f15c55c47017a13106d3c793b8b',
    ),
    '第四十六条': (
        '（指定介護予防小規模多機能型居宅介護事業者の代表者）',
        'preventive-small-scale-staff-article46',
        '5ef61a552960620b573d336583d634842a33bf64f45ea586b6b56aab67ada061',
    ),
}

OVERVIEW = '''<section class="handbook-role" aria-labelledby="preventive-small-scale-staff-roles">
<h3 id="preventive-small-scale-staff-roles">職種別の配置基準</h3>
<p class="handbook-working-note">国の基準省令の2024年4月1日施行版をもとに、介護予防小規模多機能型居宅介護の配置を整理しています。後の改正、指定権者の条例・取扱いと事業所への適用を確認してください。</p>
<nav aria-label="職種別の配置基準"><ul>
<li><a href="#preventive-small-scale-staff-day">従業者：日中（通い・訪問）</a></li>
<li><a href="#preventive-small-scale-staff-night">従業者：夜間・深夜</a></li>
<li><a href="#preventive-small-scale-staff-cm">介護支援専門員</a></li>
<li><a href="#preventive-small-scale-staff-manager">管理者</a></li>
<li><a href="#preventive-small-scale-staff-representative">事業者の代表者</a></li>
<li><a href="#preventive-small-scale-staff-integrated">サテライト型・一体運営の特例</a></li>
</ul></nav>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-day">従業者：日中（通い・訪問）</h4>
<p>夜間・深夜以外の時間帯は、常勤換算方法で、通いサービスの提供に当たる従業者を利用者3人またはその端数ごとに1人以上、訪問サービスの提供に当たる従業者を1人以上置きます。利用者数は原則として前年度の平均値（新規指定時は推定数）を用います。</p>
<p>従業者のうち1人以上は常勤、1人以上は看護師または准看護師とします。併設施設や同一敷地内事業所がある場合の兼務条件は第44条第6項を確認してください。<a href="#preventive-small-scale-staff-article44">基準第44条へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-night">従業者：夜間・深夜</h4>
<p>夜間・深夜の時間帯を通じて、夜勤（宿直勤務を除く）に当たる従業者を1人以上、宿直勤務に当たる従業者を必要な数以上置きます。</p>
<p>宿泊サービスの利用者がいない場合で、夜間・深夜を通じて訪問サービスを提供するための必要な連絡体制を整備しているときは、夜勤・宿直の従業者を置かないことができます。<a href="#preventive-small-scale-staff-article44">基準第44条第1項・第5項へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-cm">介護支援専門員</h4>
<p>登録者のサービス利用計画および介護予防小規模多機能型居宅介護計画の作成に専ら従事する介護支援専門員を置きます（厚生労働大臣が定める研修の修了が必要）。利用者の処遇に支障がない場合は、当該事業所の他職務や所定の併設施設の職務に従事できます。<a href="#preventive-small-scale-staff-article44">基準第44条第10項・第11項へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-manager">管理者</h4>
<p>事業所ごとに専らその職務に従事する常勤の管理者を置きます（管理上支障がない場合の兼務、サテライト型での本体管理者の充当規定あり）。所定の施設・事業所等で3年以上認知症の人の介護に従事した経験と、厚生労働大臣が定める研修の修了が必要です。<a href="#preventive-small-scale-staff-article45">基準第45条へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-representative">事業者の代表者</h4>
<p>認知症の人の介護に従事した経験、または保健医療・福祉サービスの経営に携わった経験に加え、厚生労働大臣が定める研修の修了が必要です。<a href="#preventive-small-scale-staff-article46">基準第46条へ</a></p></section>
<section class="handbook-role"><h4 id="preventive-small-scale-staff-integrated">サテライト型・一体運営の特例</h4>
<p>サテライト型事業所では、本体事業所との密接な連携のもと、訪問従業者の配置緩和、宿直や看護職員の不配置、介護支援専門員に代える研修修了者の配置に関する特例があります（第44条第7項〜第9項・第12項）。</p>
<p>また、指定小規模多機能型居宅介護の指定を併せて受け、同じ事業所で一体的に運営している場合は、介護側の基準第63条第1項〜第12項の人員基準を満たすことで、介護予防側の基準を満たしているとみなせます。<a href="#preventive-small-scale-staff-article44">基準第44条第13項へ</a></p></section>
</section>'''


def add_preventive_small_scale_multifunctional_staffing_overview(content: str, path: Path) -> tuple[str, int]:
    if path != PAGE:
        return content, 0
    if content.count(INSERT_AFTER) != 1 or 'id="preventive-small-scale-staff-roles"' in content:
        raise RuntimeError('Unexpected preventive small-scale multifunctional staffing structure')
    for number, (label, anchor, expected_hash) in SOURCES.items():
        start = ('<details class="handbook-source"><summary><span class="handbook-source-label">'
                 + number + '</span><span>' + label + '</span></summary>')
        if content.count(start) != 1:
            raise RuntimeError('Missing or duplicate preventive small-scale staffing source: ' + number)
        pos = content.index(start)
        end = content.find('</details>', pos)
        if end < 0:
            raise RuntimeError('Unclosed preventive small-scale staffing source: ' + number)
        record = content[pos:end]
        original = re.findall(r'<p class="handbook-original">(.*?)</p>', record, flags=re.DOTALL)
        if (len(original) != 1 or '収載資料の版・施行日：2024-04-01' not in record or
                hashlib.sha256(original[0].encode('utf-8')).hexdigest() != expected_hash):
            raise RuntimeError('Preventive small-scale staffing source changed; review before publication: ' + number)
        content = content.replace(start, start.replace('<summary>', f'<summary id="{anchor}">', 1), 1)
    return content.replace(INSERT_AFTER, INSERT_AFTER + OVERVIEW, 1), 1
