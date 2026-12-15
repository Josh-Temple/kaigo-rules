#!/usr/bin/env python3
"""Combine private handbook and DB-search experiments, without deploying.

This is a partial site, not a release candidate. Its search data includes
currently published but not fully reviewed material; it must remain private.
"""
from __future__ import annotations

import datetime
import gzip
import hashlib
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_github_pages_handbook_all_pilot as handbook
import build_github_pages_qa_details_pilot as qa_details
import build_github_pages_legal_details_pilot as legal_details
import localize_github_pages_links_pilot as navigation
import build_github_pages_information_pilot as information
import build_github_pages_fee_details_pilot as fee_details
import build_github_pages_legislation_pilot as legislation
from search_index_codec import decode_search_dataset

ROOT = Path(__file__).resolve().parents[1]
STATIC_FILES = {
    "index.html", "app.mjs", "search.mjs", "rank-core.mjs", "style.css",
    "services.json", "core.json", "core.json.gz", "codec.mjs", "load-json.mjs", "qa.html", "qa-app.mjs", "qa-projection.mjs",
    "qa-core.mjs", "qa-options.json", "qa.json", "qa.json.gz",
}
CORE_GROUPS = {"law", "ordinance", "unitPrice", "delegated", "notice"}
QA_GROUPS = {"qa"}
GROUPS = CORE_GROUPS | QA_GROUPS
ROW_FIELDS = {"id", "title", "href", "excerpt", "excerptField", "sourceUrl", "serviceId",
              "serviceLabel", "regionClass", "unitPrice", "checkedAt", "statusText", "fields",
              "serviceCode", "scope", "currentServiceScope", "issuedSource", "number"}
SECRET_PATTERNS = [
    re.compile(rb"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(rb"\b(?:ghp_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b"),
    re.compile(rb"\bsk-(?:proj-|live-)?[A-Za-z0-9_-]{30,}\b"),
    re.compile(rb"\bAKIA[A-Z0-9]{16}\b"),
    re.compile(rb"\bAIza[0-9A-Za-z_-]{35}\b"),
]

AMENDMENT_SOURCES = (
    ("data/remuneration-amendment-events.json", "介護報酬告示"),
    ("data/fee-guidance-amendment-events.json", "算定上の留意事項"),
    ("data/notice-amendment-events.json", "基準解釈通知"),
)

SOURCE_CHAIN_FILES = (
    "data/remuneration-source-chain.json",
    "data/fee-guidance-source-chain.json",
    "data/notice-source-chain.json",
)

SKELETON_FILES = (
    "data/remuneration-current-skeleton.json",
    "data/fee-guidance-current-skeleton.json",
    "data/notice-current-skeleton.json",
)

COMPARE_DIMENSIONS = (
    ("manager", "管理者"),
    ("roles", "配置職種"),
    ("headcount", "必要人数"),
    ("fulltime", "常勤・非常勤"),
    ("exclusivity", "専従・兼務"),
    ("qualification", "資格要件"),
    ("fte", "常勤換算"),
    ("equipment", "設備基準"),
    ("training", "委員会・研修"),
    ("records", "記録の保存"),
    ("fees", "加算・減算"),
)

COMPARE_PRESETS = (
    ("dayservice", "community-dayservice", "通所介護 vs 地域密着型通所介護"),
    ("dayservice", "dayrehab", "通所介護 vs 通所リハビリテーション"),
    ("homevisit", "homebath", "訪問介護 vs 訪問入浴介護"),
    ("homevisit", "night-homevisit", "訪問介護 vs 夜間対応型訪問介護"),
    ("elderly-welfare-facility", "elderly-health-facility", "特養 vs 老健"),
    ("homebath", "preventive-homebath", "訪問入浴介護 vs 介護予防訪問入浴介護"),
    ("small-scale-multifunctional", "preventive-small-scale-multifunctional", "小規模多機能 vs 介護予防小規模多機能"),
    ("dementia-group-home", "preventive-dementia-group-home", "グループホーム vs 介護予防グループホーム"),
)

# Verified role summaries strictly from the 17 primary-source-bound reader enhancement modules
# in scripts/handbook_reader_enhancements.py (never from quarantined mesh-* entries).
VERIFIED_READER_ROLE_SUMMARIES: dict[str, str] = {
    "community-dayservice": "生活相談員・看護職員・介護職員・機能訓練指導員・管理者（定員18人以下／検証済リーダー掲載）",
    "elderly-welfare-facility": "医師・生活相談員・介護職員・看護職員・栄養士／管理栄養士・機能訓練指導員・介護支援専門員・管理者（検証済リーダー掲載）",
    "elderly-health-facility": "医師・薬剤師・看護職員・介護職員・支援相談員・PT/OT/ST・栄養士／管理栄養士・介護支援専門員・管理者（検証済リーダー掲載）",
    "care-medical-institution": "医師・薬剤師・看護職員・介護職員・リハビリ職・栄養士・介護支援専門員・管理者（検証済リーダー掲載）",
    "homebath": "看護職員（1人以上）・介護職員（2人以上）・管理者（訪問時は原則看護1＋介護2／検証済リーダー掲載）",
    "preventive-homebath": "看護職員（1人以上）・介護職員（1人以上）・管理者（訪問時は原則看護1＋介護1／検証済リーダー掲載）",
    "night-homevisit": "オペレーター・面接相談員・定期巡回／随時訪問従業者・管理者（検証済リーダー掲載）",
    "nursing-small-scale-multifunctional": "看護職員・介護従業者（通い・訪問・夜勤/宿直）・介護支援専門員・管理者（検証済リーダー掲載）",
    "dementia-dayservice": "生活相談員・看護職員／介護職員・機能訓練指導員・管理者（単独型/併設型・共用型／検証済リーダー掲載）",
    "preventive-dementia-dayservice": "生活相談員・看護職員／介護職員・機能訓練指導員・管理者（予防基準・単独型/併設型・共用型／検証済リーダー掲載）",
    "dementia-group-home": "介護従業者（日中・夜間/深夜）・計画作成担当者（原則介護支援専門員）・管理者・代表者（検証済リーダー掲載）",
    "preventive-dementia-group-home": "介護従業者（日中・夜間/深夜）・計画作成担当者（原則介護支援専門員）・管理者・代表者（予防基準／検証済リーダー掲載）",
    "homecaremanagement": "医師／歯科医師・薬剤師・歯科衛生士・管理栄養士（提供内容に応じた適当数／検証済リーダー掲載）",
    "preventive-homecaremanagement": "医師／歯科医師・薬剤師・歯科衛生士・管理栄養士（予防基準・適当数／検証済リーダー掲載）",
    "preventive-small-scale-multifunctional": "従業者（通い・訪問・夜勤/宿直、看護職員含む）・介護支援専門員・管理者・代表者（予防基準／検証済リーダー掲載）",
    "care-management": "介護支援専門員・管理者（原則主任介護支援専門員／検証済リーダー掲載）",
    "community-elderly-facility": "設備基準検証済リーダー掲載（人員基準は個別手引の原典省令を参照）",
}

VERIFICATION_STATUS_LABELS: dict[str, str] = {
    "KNOWN_AFTER_TEXT": "改正後本文確認済",
    "STRUCTURAL_EVENT_CONFIRMED": "構成・改正事実確認済",
    "SOURCE_SCOPE_CONFIRMED": "資料収載範囲確認済",
}

OPERATION_LABELS: dict[str, str] = {
    "insert": "新設",
    "insert_multiple": "複数項目新設",
    "insert_fragment": "一部追記",
    "replace": "改定・置換",
    "replace_fragment": "一部改正",
    "replace_multiple_fragments": "複数箇所改正",
    "replace_or_insert_fragment": "改正・追記",
    "append_fragments": "留意事項追記",
    "modify": "取扱変更",
    "renumber": "項番繰下げ・再編",
    "split_and_relocate_fragment": "項目分離・再編",
    "temporary_transition": "経過措置（期間限定）",
    "delete_expired_transition_fragment": "経過措置終了に伴う整理",
    "unchanged_in_comparison": "改正対象外の確認",
    "document_scope_observation": "資料収載範囲の確認",
}

# Verified structured comparison profiles backed strictly by:
# (a) public non-quarantined data/handbook-content.json (dayservice, dayrehab, homevisit, small-scale-multifunctional)
# (b) scripts/handbook_reader_enhancements.py verified primary-source readers
# (c) shared Ordinance 37/34/35/36/39/40 & /guide/safety-compliance verified principles
# Each cell: (state, text, chapter_slug_or_guide_rel)
# state in: "verified", "未確認", "比較対象外", "該当なし", "データ未収載"
VERIFIED_COMPARE_PROFILES: dict[str, dict[str, object]] = {
    "dayservice": {
        "source_basis": "公開手引データ（handbook-content）＋基準省令第37号＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置。管理上支障がない場合は自事業所の他職務や他事業所・施設等の職務と兼務可。", "handbook:staffing"),
            "roles": ("verified", "生活相談員、看護職員（看護師・准看護師）、介護職員、機能訓練指導員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "生活相談員：提供時間数以上。看護職員：単位ごとに1人以上確保。介護職員：利用者15人以下は平均提供時間数以上、15人超は規定算式＋常時1人以上。機能訓練指導員：事業所ごとに1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。生活相談員・介護職員のうち常勤要件は基準省令第93条・手引で確認（生活相談員または介護職員のうち1人以上常勤）。", "handbook:staffing"),
            "exclusivity": ("verified", "管理者は原則専従（支障なければ兼務可）。看護職員は提供時間を通じた事業所内専従不要（密接な連携・外部契約確保可）。機能訓練指導員は同事業所の他職務と兼務可。", "handbook:staffing"),
            "qualification": ("verified", "看護職員：看護師・准看護師。機能訓練指導員：理学療法士・作業療法士・言語聴覚士・看護職員・柔道整復師・あん摩マッサージ指圧師・一定実務経験のあるはり師・きゅう師等。生活相談員は自治体要件も要確認。", "handbook:staffing"),
            "fte": ("verified", "生活相談員・介護職員は提供日・単位ごとの勤務延時間数で算定（常勤換算ではなく提供時間数・平均提供時間数基準）。", "handbook:staffing"),
            "equipment": ("verified", "食堂・機能訓練室（利用者1人当たり3㎡以上等）、静養室、相談室、事務室、消火設備等を基準省令第95条で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止委員会・指針・研修、感染症対策委員会・指針・研修・訓練、BCP策定・研修・訓練、認知症介護基礎研修（無資格者対象）が義務化。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。多くの自治体条例で5年間と定められているため所管自治体の条例確認が必須。", "handbook:records"),
        },
    },
    "community-dayservice": {
        "source_basis": "地域密着型通所介護 人員基準リーダー（省令第34号 2025年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置（基準第21条）。管理上支障がない場合の兼務条件は原典・指定権者で確認。", "handbook:staffing"),
            "roles": ("verified", "生活相談員、看護職員、介護職員、機能訓練指導員、管理者（利用定員18人以下の地域密着型サービス）。", "handbook:staffing"),
            "headcount": ("verified", "生活相談員：勤務時間合計÷提供時間数≧1。看護職員：単位ごとに1人以上確保（定員10人以下は看護・介護いずれか1人以上の特例あり）。機能訓練指導員：1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。従業者の常勤要件・定員10人以下特例での常勤取扱いは基準第20条と指定権者基準で確認。", "handbook:staffing"),
            "exclusivity": ("verified", "生活相談員は提供時間帯に専従（一定条件で地域での相談・会議時間を算入可）。看護職員は提供時間を通じた事業所内専従不要で外部連携確保可。", "handbook:staffing"),
            "qualification": ("verified", "看護職員：看護師・准看護師。生活相談員・機能訓練指導員の具体的資格要件は基準省令および指定権者（市町村）の取扱いで確認。", "handbook:staffing"),
            "fte": ("verified", "生活相談員・介護職員は提供日・単位ごとの勤務延時間数で算定（定員10人以下特例あり）。", "handbook:staffing"),
            "equipment": ("verified", "食堂・機能訓練室等の設備基準を地域密着型基準省令第22条で規定（細部は手引・市町村条例を確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化・感染症対策の委員会・研修・訓練、BCP策定、運営推進会議の開催、認知症介護基礎研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例で5年間とする例が多いため指定権者条例を確認。", "handbook:records"),
        },
    },
    "dayrehab": {
        "source_basis": "公開手引データ（handbook-content）＋基準省令第37号＋横断ガイド",
        "dims": {
            "manager": ("verified", "管理者は医師や理学療法士等、条文で定める者に必要な管理の代行をさせることが可能。常勤・兼務可否は病院・診療所・老健・介護医療院の施設区分ごとに確認。", "handbook:staffing"),
            "roles": ("verified", "医師、理学療法士・作業療法士・言語聴覚士（リハ専門職）、看護職員・介護職員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "医師：事業所ごとに1人以上。リハ専門職：単位ごとに利用者100人ごと1人以上（診療所は常勤換算0.1以上の緩和規定あり）。全体（リハ職＋看護＋介護）：10人以下1人以上、10人超は利用者数÷10以上。", "handbook:staffing"),
            "fulltime": ("verified", "医師は常勤原則（老健・介護医療院のみなし規定あり）。診療所等の形態別条件を要確認。", "handbook:staffing"),
            "exclusivity": ("verified", "提供単位ごとに専らサービスを提供する職員を確保。介護予防通所リハと一体運営する場合はみなし規定あり。", "handbook:staffing"),
            "qualification": ("verified", "医師、PT/OT/ST、看護師・准看護師、介護職員。診療所特例では通所リハ等に1年以上従事した看護師も対象。", "handbook:staffing"),
            "fte": ("verified", "診療所のリハ専門職等配置で「常勤換算0.1以上」の規定あり。通常単位は利用者数÷10以上等の基準で確認。", "handbook:staffing"),
            "equipment": ("verified", "病院・診療所・老健・介護医療院として必要な設備および通所リハ専用スペース・器械器具を基準省令第112条で規定。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策の委員会・研修・訓練、BCP策定・研修・訓練、認知症介護基礎研修（無資格者対象）。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例により5年間となる場合があるため所管自治体を確認。", "handbook:records"),
        },
    },
    "homevisit": {
        "source_basis": "公開手引データ（handbook-content）＋基準省令第37号＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置（省令第6条）。管理に支障がない場合のみ自事業所の他職務や他事業所・施設等と兼務可。", "handbook:staffing"),
            "roles": ("verified", "管理者、サービス提供責任者、訪問介護員等。", "handbook:staffing"),
            "headcount": ("verified", "訪問介護員等：常勤換算2.5以上。サービス提供責任者：利用者40人または端数ごとに1人以上（3条件すべて満たす場合のみ50人基準特例あり）。", "handbook:staffing"),
            "fulltime": ("verified", "管理者：常勤原則。サービス提供責任者：常勤の訪問介護員等から配置（40人超事業所では条件付きで非常勤の常勤換算併用可）。", "handbook:staffing"),
            "exclusivity": ("verified", "管理者・サービス提供責任者とも原則専従。サ責は支障がない場合に限り同一敷地内の定期巡回・夜間対応型訪問介護での従事例外あり。", "handbook:staffing"),
            "qualification": ("verified", "訪問介護員等：介護福祉士・初任者研修修了者等。サ責：介護福祉士・実務者研修修了者・旧1級相当等（初任者研修のみでは不可）。管理者固有資格は未確認（省令第6条は常勤・専従・兼務を規定）。", "handbook:staffing"),
            "fte": ("verified", "訪問介護員等は常勤換算方法で2.5以上（管理者等の他職務時間を無条件合算しない）。サ責の常勤換算利用は40人超の条件付き。", "handbook:staffing"),
            "equipment": ("verified", "事業の運営に必要な広さの専用区画・設備・備品、手指洗浄設備等を基準省令第7条で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策の委員会・指針・研修・訓練、BCP策定・研修・訓練、ハラスメント対策。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。多くの自治体条例で5年間と定められているため所管自治体の条例を確認。", "handbook:records"),
        },
    },
    "homebath": {
        "source_basis": "訪問入浴介護 人員基準リーダー（省令第37号第45・46条）＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置（基準第46条）。管理上支障がない場合の兼務可否は原典で確認。", "handbook:staffing"),
            "roles": ("verified", "看護職員（看護師・准看護師）、介護職員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "事業所ごとに看護職員1人以上・介護職員2人以上。訪問時は原則看護職員1人＋介護職員2人（うち1人をサービス提供責任者とする）。", "handbook:staffing"),
            "fulltime": ("verified", "訪問入浴介護従業者のうち1人以上は常勤。管理者は常勤原則。", "handbook:staffing"),
            "exclusivity": ("verified", "管理者は原則専従。訪問時の看護職員は、身体状態安定＋主治医意見確認の例外で介護職員代替可（事業所配置自体は免除されない）。", "handbook:staffing"),
            "qualification": ("verified", "看護職員：看護師または准看護師。介護職員の資格要件・研修要件は原典・指定権者で確認。", "handbook:staffing"),
            "fte": ("該当なし", "国の基準省令第45条は実人数（看護1人以上・介護2人以上、うち1人以上常勤）で規定しており、訪問介護のような常勤換算2.5規定はありません。", "handbook:staffing"),
            "equipment": ("verified", "事務室・相談区画、浴槽等の入浴設備・備品を基準省令第47条で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策の委員会・指針・研修・訓練、BCP策定・研修・訓練、認知症介護基礎研修（無資格者対象）。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例による5年保存の有無を所管自治体で確認。", "handbook:records"),
        },
    },
    "preventive-homebath": {
        "source_basis": "介護予防訪問入浴介護 人員基準リーダー（省令第35号第47・48条）＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置（予防基準第48条）。", "handbook:staffing"),
            "roles": ("verified", "看護職員（看護師・准看護師）、介護職員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "事業所ごとに看護職員1人以上・介護職員1人以上（通常型は介護職員2人以上）。訪問時も原則看護1人＋介護1人。", "handbook:staffing"),
            "fulltime": ("verified", "介護予防訪問入浴介護従業者のうち1人以上は常勤。管理者は常勤原則。", "handbook:staffing"),
            "exclusivity": ("verified", "管理者は原則専従。訪問時の看護職員代替例外（主治医意見確認）あり（事業所配置の免除ではない）。通常型との一体運営特例は原典確認。", "handbook:staffing"),
            "qualification": ("verified", "看護職員：看護師または准看護師。", "handbook:staffing"),
            "fte": ("該当なし", "予防基準第47条は実人数（看護1人以上・介護1人以上、うち1人以上常勤）で規定。", "handbook:staffing"),
            "equipment": ("verified", "予防基準省令の設備基準（事務室・入浴設備等）を原典確認。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策・BCP策定および研修・訓練（通常型と一体運営時の取扱いは原典確認）。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "night-homevisit": {
        "source_basis": "夜間対応型訪問介護 管理者明確化リーダー（省令第34号第6・7条）＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従の管理者を配置（第7条）。自事業所内兼務は管理上の支障がないこと、他事業所・施設等との兼務は指定や一体運営等の条件充足が必要。", "handbook:staffing"),
            "roles": ("verified", "オペレーター、面接相談員、定期巡回・随時訪問を行う訪問介護員等、管理者（細部は基準省令第6条を確認）。", "handbook:staffing"),
            "headcount": ("未確認", "職種別の具体的な配置人数・オペレーションセンター未設置時の特例は、手引の人員基準章（省令第34号第6条）の原典で確認してください。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。その他職種の常勤要件は省令第34号第6条で確認。", "handbook:staffing"),
            "exclusivity": ("verified", "管理者は原則専従（自事業所内・他事業所との兼務は管理上支障なし＋一体運営等条件）。", "handbook:staffing"),
            "qualification": ("未確認", "オペレーター・面接相談員・訪問介護員等の資格要件は省令第34号第6条の原典で確認してください。", "handbook:staffing"),
            "fte": ("未確認", "常勤換算の適用有無・算定方法は省令第34号第6条および指定権者基準で確認してください。", "handbook:staffing"),
            "equipment": ("verified", "オペレーションセンター設備・ケアコール端末等の設備基準を省令第34号第8条で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策の委員会・指針・研修・訓練、BCP策定・研修・訓練。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "elderly-welfare-facility": {
        "source_basis": "介護老人福祉施設（特養）人員基準リーダー（省令第39号 2025年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "施設ごとに常勤・原則専従の管理者を配置（基準第21条）。兼務可否・資格要件（社会福祉主事等）は施設基準原典と指定権者で確認。", "handbook:staffing"),
            "roles": ("verified", "医師、生活相談員、介護職員、看護職員、栄養士又は管理栄養士、機能訓練指導員、介護支援専門員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "医師：必要数。生活相談員：入所者100人ごと1人以上。介護＋看護合計：常勤換算で入所者3人ごと1人以上。看護内数：30人以下1、31〜50人2、51〜130人3、130人超は50人ごと+1。栄養士1人以上（40人以下連携例外あり）。", "handbook:staffing"),
            "fulltime": ("verified", "生活相談員は常勤。看護職員は1人以上常勤。介護職員は常勤が常時1人以上従事（第13条・第43条）。", "handbook:staffing"),
            "exclusivity": ("verified", "従来型・ユニット型・サテライト型や併設事業所との兼務条件は施設類型ごとに基準省令第2条・第21条で確認。", "handbook:staffing"),
            "qualification": ("verified", "医師、看護師・准看護師、栄養士/管理栄養士、介護支援専門員、生活相談員（社会福祉主事等）、機能訓練指導員。", "handbook:staffing"),
            "fte": ("verified", "介護職員＋看護職員の合計を常勤換算で入所者3人（または端数）ごとに1人以上（例：入所者100人なら34人分以上）。看護職員の人数要件も常勤換算で内数確保。", "handbook:staffing"),
            "equipment": ("verified", "居室（原則個室・定員・床面積）、医務室、食堂・機能訓練室、浴室等を省令第39号で規定（従来型・ユニット型別）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化（施設は委員会・指針・研修が必須）・感染症対策・BCP策定・協力医療機関との連携・認知症介護基礎研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例による5年保存の有無を所管自治体で確認。", "handbook:records"),
        },
    },
    "elderly-health-facility": {
        "source_basis": "介護老人保健施設（老健）人員基準リーダー（省令第40号 2024年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "原則として都道府県知事の承認を受けた医師が管理（基準第23条・法規定）。常勤・兼務条件は原典で確認。", "handbook:staffing"),
            "roles": ("verified", "医師、薬剤師、看護職員、介護職員、支援相談員、理学療法士・作業療法士・言語聴覚士、栄養士又は管理栄養士、介護支援専門員、管理者。", "handbook:staffing"),
            "headcount": ("verified", "医師：常勤換算で入所者数÷100以上（原則常勤1以上）。薬剤師：適当数（通知標準：入所者数÷300以上）。看護＋介護合計：常勤換算で入所者3人ごと1人以上（標準比率 看護2/7・介護5/7）。支援相談員：1人以上（100人超は超過分÷100加算）。PT/OT/ST：入所者数÷100以上。栄養士：定員100人以上で1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "医師は原則常勤1人以上。支援相談員は原則常勤。看護・介護に一部非常勤を充てる場合は必要数の7割程度の常勤確保等の通知条件あり。", "handbook:staffing"),
            "exclusivity": ("verified", "併設通所リハ等との勤務時間は勤務表で明確に区分。病院・診療所併設時の医師・栄養士等の兼務特例は条件付きで原典確認。", "handbook:staffing"),
            "qualification": ("verified", "医師、薬剤師、看護師・准看護師、PT/OT/ST、支援相談員、栄養士/管理栄養士、介護支援専門員。", "handbook:staffing"),
            "fte": ("verified", "医師（÷100）・看護＋介護合計（3:1、例：100人で34人分以上）・PT/OT/ST（÷100）・100人超の支援相談員いずれも常勤換算で算定。", "handbook:staffing"),
            "equipment": ("verified", "療養室、診察室、機能訓練室、談話室、食堂、浴室等を省令第40号で規定（従来型・ユニット型別）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化（委員会・指針・研修）・感染症対策・BCP策定・協力医療機関との連携・認知症介護基礎研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例による5年保存の有無を所管自治体で確認。", "handbook:records"),
        },
    },
    "small-scale-multifunctional": {
        "source_basis": "公開手引データ（handbook-content）＋省令第34号＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従。認知症介護経験3年以上＋厚生労働大臣が定める研修（認知症対応型サービス事業管理者研修等）修了が必須。サテライトは支障なければ本体管理者兼任可。", "handbook:staffing"),
            "roles": ("verified", "事業者の代表者、管理者、小規模多機能型居宅介護従業者（通い・訪問・夜勤/宿直、うち看護師・准看護師1人以上）、介護支援専門員（計画作成担当）。", "handbook:staffing"),
            "headcount": ("verified", "通い：利用者3人ごと常勤換算1以上。訪問：原則常勤換算1以上。夜勤：1以上（宿直除く）、宿直：必要数（宿泊者ゼロ＋夜間連絡体制整備時は省略例外あり）。看護職員：従業者のうち1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。従業者のうち少なくとも1人は常勤（管理者の常勤で代替しない）。", "handbook:staffing"),
            "exclusivity": ("verified", "介護支援専門員は原則専従（処遇に支障なければ自事業所の他職務・所定併設施設と兼務可）。併設施設等との従業者兼務は各事業所の基準充足が前提。", "handbook:staffing"),
            "qualification": ("verified", "代表者：認知症介護又は経営経験＋開設者研修。管理者：認知症介護3年以上＋管理者研修。ケアマネ：所定研修（計画作成担当者研修）修了。看護：看護師・准看護師。", "handbook:staffing"),
            "fte": ("verified", "通い（利用者3人ごと常勤換算1以上）・訪問（原則常勤換算1以上）に常勤換算を適用。利用者数は原則前年度平均値。", "handbook:staffing"),
            "equipment": ("verified", "居間・食堂、台所、宿泊室、浴室等の設備基準を省令第34号で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化・感染症対策・BCP策定・運営推進会議・代表者/管理者/計画作成担当者研修・認知症介護基礎研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "preventive-small-scale-multifunctional": {
        "source_basis": "介護予防小規模多機能型居宅介護 人員基準リーダー（省令第36号 2024年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "事業所ごとに常勤・原則専従（基準第45条）。認知症介護3年以上経験＋厚生労働大臣が定める研修修了が必須（サテライト充当規定あり）。", "handbook:staffing"),
            "roles": ("verified", "事業者の代表者、管理者、従業者（日中：通い・訪問、夜間/深夜：夜勤・宿直、うち看護職員1人以上）、介護支援専門員。", "handbook:staffing"),
            "headcount": ("verified", "通い：利用者3人ごと常勤換算1以上。訪問：常勤換算1以上。夜勤1以上（宿直除く）・宿直必要数（宿泊者なし＋連絡体制整備で省略例外あり）。看護職員1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。従業者のうち1人以上は常勤。", "handbook:staffing"),
            "exclusivity": ("verified", "介護支援専門員は原則専従（支障なければ自事業所他職務・所定併設施設兼務可）。通常型との一体運営時は合算・みなし規定を原典確認。", "handbook:staffing"),
            "qualification": ("verified", "代表者・管理者・介護支援専門員それぞれ所定研修修了が必須。看護職員は看護師・准看護師。", "handbook:staffing"),
            "fte": ("verified", "日中（通い3:1、訪問1以上）に常勤換算を適用（基準第44条）。", "handbook:staffing"),
            "equipment": ("verified", "予防地域密着型基準省令第36号の設備基準（居間・食堂・宿泊室等）を原典確認。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化・感染症対策・BCP策定・運営推進会議・所定研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "dementia-dayservice": {
        "source_basis": "認知症対応型通所介護 人員基準リーダー（省令第34号 2025年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "単独型・併設型は事業所ごとに常勤・原則専従（基準第43条）。必要な知識・経験＋厚生労働大臣が定める研修修了が必要。", "handbook:staffing"),
            "roles": ("verified", "単独型・併設型：生活相談員、看護職員又は介護職員、機能訓練指導員、管理者。共用型：本体事業所・施設の人員基準と合算。", "handbook:staffing"),
            "headcount": ("verified", "生活相談員：勤務時間合計÷提供時間数≧1。看護又は介護職員：単位ごとに1人以上かつ勤務時間合計÷単位提供時間数≧1＋常時1人以上。機能訓練指導員：1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。生活相談員・看護職員・介護職員のうち1人以上は常勤（単独型・併設型）。", "handbook:staffing"),
            "exclusivity": ("verified", "生活相談員・看護/介護職員は専従原則（他単位兼務規定あり）。機能訓練指導員は同事業所の他職務兼務可。管理者は支障なければ兼務可。", "handbook:staffing"),
            "qualification": ("verified", "管理者は所定研修修了が必要。機能訓練指導員は訓練能力を有する者。生活相談員・看護職員の資格は原典・指定権者で確認。", "handbook:staffing"),
            "fte": ("verified", "生活相談員・看護/介護職員は提供日・単位ごとの勤務延時間数で算定。", "handbook:staffing"),
            "equipment": ("verified", "単独型・併設型と共用型で設備基準が異なる（省令第34号第44条・第46条を確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策・BCP策定・運営推進会議・管理者研修・認知症介護基礎研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "preventive-dementia-dayservice": {
        "source_basis": "介護予防認知症対応型通所介護 人員基準リーダー（省令第36号 2024年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "単独型・併設型は事業所ごとに常勤・原則専従（予防基準第6条）。必要な知識・経験＋厚生労働大臣が定める研修修了が必要。", "handbook:staffing"),
            "roles": ("verified", "単独型・併設型：生活相談員、看護職員又は介護職員、機能訓練指導員、管理者。共用型は本体基準と合算。", "handbook:staffing"),
            "headcount": ("verified", "生活相談員：勤務時間合計÷提供時間数≧1。看護/介護職員：単位ごとに1人以上＋勤務時間合計÷提供時間数≧1＋常時1人以上。機能訓練指導員：1人以上。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。生活相談員・看護/介護職員のうち1人以上は常勤。", "handbook:staffing"),
            "exclusivity": ("verified", "原則専従（機能訓練指導員の他職務兼務、管理者の支障なし兼務、通常型との一体運営特例は原典確認）。", "handbook:staffing"),
            "qualification": ("verified", "管理者の所定研修修了が必要。", "handbook:staffing"),
            "fte": ("verified", "提供日・単位ごとの勤務延時間数で算定（予防基準第5条）。", "handbook:staffing"),
            "equipment": ("verified", "予防地域密着型基準省令第36号（単独型・併設型／共用型別）を確認。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策・BCP策定・運営推進会議・所定研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "dementia-group-home": {
        "source_basis": "認知症対応型共同生活介護（グループホーム）人員基準リーダー（省令第34号 2025年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "共同生活住居ごとに常勤・原則専従（基準第91条）。認知症介護3年以上経験＋所定研修修了が必要（サテライト充当規定あり）。", "handbook:staffing"),
            "roles": ("verified", "介護従業者（日中・夜間/深夜）、計画作成担当者（原則1人以上介護支援専門員）、管理者、事業者の代表者。", "handbook:staffing"),
            "headcount": ("verified", "日中：共同生活住居ごとに利用者3人ごと常勤換算1以上（常時1人以上）。夜間・深夜：住居ごとに夜勤1人以上（宿直不可。同一階隣接3ユニット＋安全対策の特例で全体2人以上あり）。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。介護従業者のうち1人以上は常勤。", "handbook:staffing"),
            "exclusivity": ("verified", "計画作成担当者は原則専従（支障なければ自事業所他職務可）。併設小多機・看多機のケアマネ連携時は配置例外あり。", "handbook:staffing"),
            "qualification": ("verified", "代表者・管理者・計画作成担当者それぞれ所定研修修了要件あり（管理者は認知症介護3年以上経験）。計画作成担当者は原則1人以上介護支援専門員。", "handbook:staffing"),
            "fte": ("verified", "日中の介護従業者に常勤換算（ユニットごと3:1）を適用（基準第90条）。", "handbook:staffing"),
            "equipment": ("verified", "共同生活住居・居室（原則個室）・居間・食堂・台所・浴室等を省令第34号第93条で規定（原典確認）。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化（委員会・指針・研修）・感染症対策・BCP策定・運営推進会議・外部評価・所定研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "preventive-dementia-group-home": {
        "source_basis": "介護予防認知症対応型共同生活介護 人員基準リーダー（省令第36号 2024年4月施行版）＋横断ガイド",
        "dims": {
            "manager": ("verified", "共同生活住居ごとに常勤・原則専従（予防基準第71条）。認知症介護3年以上経験＋所定研修修了が必要。", "handbook:staffing"),
            "roles": ("verified", "介護従業者（日中・夜間/深夜）、計画作成担当者（原則1人以上介護支援専門員）、管理者、事業者の代表者。", "handbook:staffing"),
            "headcount": ("verified", "日中：住居ごとに利用者3人ごと常勤換算1以上。夜間・深夜：住居ごとに夜勤1人以上（同一階隣接3ユニット＋安全対策で全体2人以上の特例あり）。", "handbook:staffing"),
            "fulltime": ("verified", "管理者は常勤原則。介護従業者のうち1人以上は常勤。", "handbook:staffing"),
            "exclusivity": ("verified", "計画作成担当者は原則専従。予防第70条第7項のケアマネ配置例外は「併設する小規模多機能型居宅介護」が対象（通常型と例外対象が異なる点に注意）。", "handbook:staffing"),
            "qualification": ("verified", "代表者・管理者・計画作成担当者の所定研修修了要件あり（介護側と一体運営時の取扱いは原典確認）。", "handbook:staffing"),
            "fte": ("verified", "日中の介護従業者に常勤換算（ユニットごと3:1）を適用（予防基準第70条）。", "handbook:staffing"),
            "equipment": ("verified", "予防地域密着型基準省令第36号の設備基準（居室・居間・食堂等）を原典確認。", "handbook:equipment"),
            "training": ("verified", "虐待防止・身体拘束適正化・感染症対策・BCP策定・運営推進会議・所定研修。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。市町村条例による5年保存の有無を確認。", "handbook:records"),
        },
    },
    "homecaremanagement": {
        "source_basis": "居宅療養管理指導 人員基準リーダー（省令第37号第85条）＋横断ガイド",
        "dims": {
            "manager": ("比較対象外", "病院・診療所・薬局として指定されるみなし指定中心のサービスのため、単独の管理者配置条文の扱いは省令第37号および医療法・薬機法で確認。", "handbook:staffing"),
            "roles": ("verified", "医師又は歯科医師、薬剤師、歯科衛生士、管理栄養士。", "handbook:staffing"),
            "headcount": ("verified", "提供する指定居宅療養管理指導の内容に応じた「適当数」（基準第85条第1項第1号）。", "handbook:staffing"),
            "fulltime": ("該当なし", "省令第85条は提供内容に応じた適当数として規定しており、一律の常勤人数規定はありません。", "handbook:staffing"),
            "exclusivity": ("該当なし", "医療機関・薬局の業務と一体的に提供されるため、単独の専従配置規定は置かれていません。", "handbook:staffing"),
            "qualification": ("verified", "医師、歯科医師、薬剤師、歯科衛生士（保健師・看護師・准看護師含む規定あり）、管理栄養士。", "handbook:staffing"),
            "fte": ("該当なし", "常勤換算による配置人数規定はありません（適当数）。", "handbook:staffing"),
            "equipment": ("verified", "病院・診療所・薬局として必要な設備を備えることを基準省令で規定。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策・BCP策定等の運営基準（医療機関等としての取扱いを含む）。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例・医療関係法令の保存期間も確認。", "handbook:records"),
        },
    },
    "preventive-homecaremanagement": {
        "source_basis": "介護予防居宅療養管理指導 人員基準リーダー（省令第35号第88条）＋横断ガイド",
        "dims": {
            "manager": ("比較対象外", "病院・診療所・薬局として提供されるサービスのため、単独の管理者配置基準ではなく医療法・薬機法および予防基準で確認。", "handbook:staffing"),
            "roles": ("verified", "医師又は歯科医師、薬剤師、歯科衛生士、管理栄養士。", "handbook:staffing"),
            "headcount": ("verified", "提供する指定介護予防居宅療養管理指導の内容に応じた「適当数」（予防基準第88条第1項第1号）。", "handbook:staffing"),
            "fulltime": ("該当なし", "一律の常勤人数規定はありません（適当数）。", "handbook:staffing"),
            "exclusivity": ("該当なし", "医療機関・薬局業務と一体提供のため単独の専従規定はありません。", "handbook:staffing"),
            "qualification": ("verified", "医師、歯科医師、薬剤師、歯科衛生士等、管理栄養士。", "handbook:staffing"),
            "fte": ("該当なし", "常勤換算による配置人数規定はありません（適当数）。", "handbook:staffing"),
            "equipment": ("verified", "病院・診療所・薬局として必要な設備を備えることを予防基準省令で規定。", "handbook:equipment"),
            "training": ("verified", "虐待防止・感染症対策・BCP策定等の運営基準。", "guide:safety-compliance"),
            "records": ("verified", "国の基準省令では完結の日から2年間保存。自治体条例・医療関係法令の保存期間も確認。", "handbook:records"),
        },
    },
}


def _is_quarantined_requirement(req: dict) -> bool:
    """Mirror scripts/prepare_handbook_publication_boundary.py quarantined() fail-closed rule."""
    rid = str(req.get("id", ""))
    desc = str(req.get("description", ""))
    return rid.startswith("mesh-") or ("Research Mesh" in desc and "隔離候補" in desc)


def _outside_source(path: Path) -> Path:
    resolved = path.resolve(strict=True)
    temp_root = Path(tempfile.gettempdir()).resolve()
    if resolved == ROOT or ROOT in resolved.parents:
        raise RuntimeError("Pilot output cannot be inside the repository")
    if resolved != temp_root and temp_root not in resolved.parents:
        raise RuntimeError("Pilot output must stay in the temporary directory")
    if not resolved.is_dir() or path.is_symlink():
        raise RuntimeError("Invalid pilot directory")
    return resolved


def _build_home_search_form() -> str:
    return (
        '<form class="home-search-form" action="./databases/search/index.html" method="get" role="search">'
        '<label for="home-q">制度・基準・国Q&amp;Aをキーワード検索</label>'
        '<div class="home-search-row">'
        '<input id="home-q" name="q" type="search" '
        'placeholder="例：生活相談員、サ責、常勤換算、処遇改善加算、身体拘束、BCP">'
        '<button type="submit">検索</button>'
        '</div>'
        '<p class="home-search-examples">検索例：'
        '<a href="./databases/search/index.html?q=%E7%94%9F%E6%B4%BB%E7%9B%B8%E8%AB%87%E5%93%A1">生活相談員</a>'
        '<a href="./databases/search/index.html?q=%E3%82%B5%E8%B2%AC">サ責</a>'
        '<a href="./databases/search/index.html?q=%E5%B8%B8%E5%8B%A4%E6%8F%9B%E7%AE%97">常勤換算</a>'
        '<a href="./databases/search/index.html?q=%E5%87%A6%E9%81%87%E6%94%B9%E5%96%84%E5%8A%A0%E7%AE%97">処遇改善加算</a>'
        '<a href="./databases/search/index.html?q=%E8%BA%AB%E4%BD%93%E6%8B%98%E6%9D%9F">身体拘束</a>'
        '<a href="./databases/search/index.html?q=BCP">BCP</a>'
        '</p>'
        '</form>'
    )


def _build_work_purpose_hub(out: Path, with_information: bool) -> str:
    if not with_information:
        return ""

    def link_item(href: str, label: str, required_file: str | None = None) -> str:
        if required_file is not None and not (out / required_file).is_file():
            return ""
        return f'<li><a href="{href}">{label}</a></li>'

    categories = [
        (
            "人員配置・勤務表",
            "職種要件・常勤換算・兼務の整理",
            [
                link_item("./compare/index.html#service-diff-compare", "サービス別の制度要件 横並び比較", "compare/index.html"),
                link_item("./compare/index.html#staffing-compare", "39サービス別 手引・基準索引一覧", "compare/index.html"),
                link_item("./databases/search/index.html?q=%E5%B8%B8%E5%8B%A4%E6%8F%9B%E7%AE%97", "常勤換算・兼務を横断検索"),
                link_item("./handbook/dayservice/staffing.html", "通所介護の人員基準", "handbook/dayservice/staffing.html"),
                link_item("./handbook/homevisit/staffing.html", "訪問介護の人員基準", "handbook/homevisit/staffing.html"),
            ],
        ),
        (
            "介護報酬・請求",
            "処遇改善・主要加算・報酬基準",
            [
                link_item("./guide/shogu-kaizen/index.html", "処遇改善加算", "guide/shogu-kaizen/index.html"),
                link_item("./guide/life-productivity/index.html", "LIFE・ADL・生産性向上", "guide/life-productivity/index.html"),
                link_item("./guide/dementia-oral-nutrition/index.html", "認知症・口腔・栄養", "guide/dementia-oral-nutrition/index.html"),
                link_item("./fees/index.html", "通所介護の報酬DB", "fees/index.html"),
            ],
        ),
        (
            "運営指導・法令遵守",
            "義務化項目・減算・運営基準の確認",
            [
                link_item("./guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症", "guide/safety-compliance/index.html"),
                link_item("./compare/index.html#ops-guides", "運営指導・加算減算横断一覧", "compare/index.html"),
                link_item("./handbook/dayservice/operations.html", "運営基準の例（通所介護）", "handbook/dayservice/operations.html"),
            ],
        ),
        (
            "日々の介護業務",
            "事故対応・身体拘束・感染症・記録・家族対応・研修",
            [
                link_item("./frontline/index.html", "日々の介護業務から探す（現場ハブ・6分野）", "frontline/index.html"),
                link_item("./frontline/index.html#cat-incident", "事故・緊急時対応／身体拘束・虐待防止", "frontline/index.html"),
                link_item("./frontline/index.html#cat-records", "介護記録・計画書／利用者・家族対応", "frontline/index.html"),
                link_item("./databases/search/qa.html", "国Q&amp;A検索（3,714件）"),
            ],
        ),
        (
            "指定・届出・更新",
            "開設手続き・変更届・資料の読み方",
            [
                link_item("./opening-guide/index.html", "開設・指定申請ガイド", "opening-guide/index.html"),
                link_item("./handbook/dayservice/notifications.html", "変更届・指定更新の例（通所介護）", "handbook/dayservice/notifications.html"),
                link_item("./start/index.html", "資料の見方・確認手順", "start/index.html"),
            ],
        ),
        (
            "制度改正",
            "適用時期・令和8年改定・最新Q&amp;A",
            [
                link_item("./compare/index.html#revisions", "制度・通知改正の適用時期一覧（通所介護）", "compare/index.html"),
                link_item("./guide/shogu-kaizen/index.html", "令和8年6月処遇改善改正", "guide/shogu-kaizen/index.html"),
                link_item("./databases/search/qa.html", "最新Vol.含む国Q&amp;A"),
            ],
        ),
    ]
    cards = []
    for title, desc, links in categories:
        active_links = "".join(link for link in links if link)
        if not active_links:
            continue
        cards.append(
            f'<li class="work-purpose-card">'
            f'<h3>{title}</h3>'
            f'<p class="work-purpose-desc">{desc}</p>'
            f'<ul>{active_links}</ul>'
            f'</li>'
        )
    if not cards:
        return ""
    return (
        '<section class="work-purpose-hub" aria-labelledby="work-purpose-heading">'
        '<h2 id="work-purpose-heading" class="home-section-heading">業務目的から探す</h2>'
        '<p class="work-purpose-lead">人員配置、報酬請求、運営指導、日々の介護業務、指定・届出、制度改正の6領域から必要な基準・解説へ直接移動できます。</p>'
        '<ul class="work-purpose-grid">' + "".join(cards) + '</ul>'
        '</section>'
    )


def _load_coverage_map() -> dict[str, dict[str, dict]]:
    cov_path = ROOT / "data/database-coverage-matrix.generated.json"
    if not cov_path.is_file():
        return {}
    cov_data = json.loads(cov_path.read_text(encoding="utf-8"))
    out_map: dict[str, dict[str, dict]] = {}
    for svc in cov_data.get("services", []):
        sid = svc.get("service_id")
        if not isinstance(sid, str):
            continue
        fam_map: dict[str, dict] = {}
        for fam in svc.get("source_families", []):
            sf = fam.get("source_family")
            if isinstance(sf, str):
                fam_map[sf] = fam
        out_map[sid] = fam_map
    return out_map


def _build_fees_cell(sid: str, coverage_map: dict[str, dict[str, dict]], out: Path) -> tuple[str, str, str, str]:
    """Return (state, text, link_href, link_label) for the 加算・減算 dimension using live coverage matrix."""
    fams = coverage_map.get(sid, {})
    remun_body = ((fams.get("remuneration_notification") or {}).get("item_body_verification") or {}).get("state", "")
    guidance_body = ((fams.get("fee_calculation_guidance") or {}).get("item_body_verification") or {}).get("state", "")
    deleg_body = ((fams.get("delegated_remuneration_criteria") or {}).get("item_body_verification") or {}).get("state", "")

    if sid == "dayservice":
        href = "../fees/index.html" if (out / "fees/index.html").is_file() else (
            f"../handbook/{sid}/additions.html" if (out / "handbook" / sid / "additions.html").is_file() else ""
        )
        label = "通所介護の報酬DBを見る" if href.endswith("fees/index.html") else "加算章を見る"
        return (
            "verified",
            "報酬告示（確認済）・別告示（確認済）・算定上の留意事項（一部収載）あり。処遇改善加算・BCP未策定減算・虐待防止未実施減算等の主要項目を確認可能。",
            href,
            label,
        )

    parts = []
    if deleg_body == "PASS":
        parts.append("別告示（大臣基準）：収載済")
    if remun_body == "PARTIAL":
        parts.append("報酬告示：一部収載")
    elif remun_body == "PASS":
        parts.append("報酬告示：収載済")
    if guidance_body == "NOT_ESTABLISHED" or not guidance_body:
        parts.append("算定上の留意事項：データ未収載（未整備）")
    else:
        parts.append(f"算定上の留意事項：{guidance_body}")
    parts.append("共通加算・減算（処遇改善・BCP・虐待防止等）は横断ガイドと各手引の加算・減算章を参照。")
    href = f"../handbook/{sid}/additions.html" if (out / "handbook" / sid / "additions.html").is_file() else ""
    label = "加算章を見る" if href else ""
    return ("データ未収載", " / ".join(parts), href, label)


def _resolve_dim_link(sid: str, target_spec: str, out: Path) -> tuple[str, str]:
    if not target_spec:
        return "", ""
    if target_spec.startswith("handbook:"):
        slug = target_spec.split(":", 1)[1]
        if (out / "handbook" / sid / f"{slug}.html").is_file():
            slug_labels = {
                "staffing": "人員基準章を見る",
                "equipment": "設備基準章を見る",
                "records": "記録・情報管理章を見る",
                "additions": "加算章を見る",
                "operations": "運営基準章を見る",
            }
            return f"../handbook/{sid}/{slug}.html", slug_labels.get(slug, "該当章を見る")
    elif target_spec.startswith("guide:"):
        gslug = target_spec.split(":", 1)[1]
        if (out / "guide" / gslug / "index.html").is_file():
            return f"../guide/{gslug}/index.html", "横断ガイドを見る"
    return "", ""


def _state_badge_html(state: str) -> str:
    if state == "verified":
        return '<span class="cmp-badge cmp-badge-ok">検証済</span>'
    cls_map = {
        "未確認": "cmp-badge-unverified",
        "比較対象外": "cmp-badge-na",
        "該当なし": "cmp-badge-none",
        "データ未収載": "cmp-badge-missing",
    }
    cls = cls_map.get(state, "cmp-badge-unverified")
    return f'<span class="cmp-badge {cls}">{html.escape(state)}</span>'


def _load_revision_lookups() -> tuple[dict[str, dict], dict[str, dict], dict[str, dict]]:
    sources_map: dict[str, dict] = {}
    sources_path = ROOT / "data/sources.json"
    if sources_path.is_file():
        raw_sources = json.loads(sources_path.read_text(encoding="utf-8"))
        if isinstance(raw_sources, list):
            for s in raw_sources:
                if isinstance(s, dict) and isinstance(s.get("id"), str):
                    sources_map[s["id"]] = s

    chain_map: dict[str, dict] = {}
    for rel in SOURCE_CHAIN_FILES:
        p = ROOT / rel
        if not p.is_file():
            continue
        raw_chain = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(raw_chain, list):
            for item in raw_chain:
                if isinstance(item, dict) and isinstance(item.get("source_id"), str):
                    chain_map[item["source_id"]] = item

    skeleton_map: dict[str, dict] = {}
    for rel in SKELETON_FILES:
        p = ROOT / rel
        if not p.is_file():
            continue
        raw_skel = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(raw_skel, list):
            for item in raw_skel:
                if isinstance(item, dict) and isinstance(item.get("id"), str):
                    skeleton_map[item["id"]] = item

    return sources_map, chain_map, skeleton_map


def _extract_transition_text(eff_to: str, operation: str, summary: str) -> str:
    if eff_to:
        return f"{eff_to}までの経過措置（期間終了済）"
    if operation == "delete_expired_transition_fragment":
        return "経過措置終了に伴う文言削除（詳細は原典にて確認）"
    if "猶予" in summary or "経過措置" in summary:
        return "特例・猶予あり（要件の詳細は原典にて確認）"
    return "原典にて確認"


def _classify_revision_status(eff_from: str, eff_to: str, today_iso: str) -> tuple[str, str]:
    if eff_to and eff_to < today_iso:
        return "past", "過去規定"
    if eff_from and eff_from > today_iso:
        return "upcoming", "今後適用"
    if eff_from and eff_from < "2024-04-01":
        return "past", "過去規定"
    return "current", "現行適用"


def _build_compare_page(out: Path, with_information: bool) -> Path:
    nav_data = json.loads((ROOT / "data/public-service-navigation.json").read_text(encoding="utf-8"))
    content_data = json.loads((ROOT / "data/handbook-content.json").read_text(encoding="utf-8"))
    content_services = content_data.get("services", {}) if isinstance(content_data, dict) else {}
    coverage_map = _load_coverage_map()

    service_labels: dict[str, str] = {}
    handbook_gen = ROOT / "data/handbook.generated.json"
    if handbook_gen.is_file():
        gen_data = json.loads(handbook_gen.read_text(encoding="utf-8"))
        for svc in gen_data.get("services", []):
            sid, lbl = svc.get("service_id"), svc.get("label")
            if isinstance(sid, str) and isinstance(lbl, str):
                service_labels[sid] = lbl

    # --- Section 1: Substantive Side-by-Side Service Comparison (Verified Data Only) ---
    compare_dataset: dict[str, dict] = {}
    for sid, profile in VERIFIED_COMPARE_PROFILES.items():
        label = service_labels.get(sid, sid)
        svc_href = f"../services/{sid}/index.html" if (out / "services" / sid / "index.html").is_file() else ""
        dims_out: dict[str, dict[str, str]] = {}
        raw_dims = profile["dims"]
        assert isinstance(raw_dims, dict)
        for dim_key, _dim_label in COMPARE_DIMENSIONS:
            if dim_key == "fees":
                st, txt, href, link_label = _build_fees_cell(sid, coverage_map, out)
            else:
                st, txt, spec = raw_dims[dim_key]
                href, link_label = _resolve_dim_link(sid, spec, out)
            dims_out[dim_key] = {
                "state": st,
                "text": txt,
                "href": href,
                "linkLabel": link_label,
            }
        compare_dataset[sid] = {
            "id": sid,
            "label": label,
            "href": svc_href,
            "sourceBasis": str(profile["source_basis"]),
            "dims": dims_out,
        }

    default_a, default_b = "dayservice", "community-dayservice"
    svc_a_data = compare_dataset[default_a]
    svc_b_data = compare_dataset[default_b]

    def _render_compare_cell(cell: dict[str, str]) -> str:
        badge = _state_badge_html(cell["state"])
        link_part = (
            f' <a class="cmp-cell-link" href="{html.escape(cell["href"], quote=True)}">{html.escape(cell["linkLabel"])}</a>'
            if cell["href"] and cell["linkLabel"] else ""
        )
        return f'<div class="cmp-cell">{badge}<p>{html.escape(cell["text"])}{link_part}</p></div>'

    static_diff_rows = []
    for dim_key, dim_label in COMPARE_DIMENSIONS:
        ca = svc_a_data["dims"][dim_key]
        cb = svc_b_data["dims"][dim_key]
        is_same = (ca["state"] == cb["state"] and ca["text"] == cb["text"])
        same_attr = ' data-same="true"' if is_same else ' data-same="false"'
        static_diff_rows.append(
            f'<tr data-dim="{html.escape(dim_key, quote=True)}"{same_attr}>'
            f'<th scope="row">{html.escape(dim_label)}</th>'
            f'<td>{_render_compare_cell(ca)}</td>'
            f'<td>{_render_compare_cell(cb)}</td>'
            f'</tr>'
        )

    preset_buttons_html = "".join(
        f'<button type="button" class="cmp-preset-btn{" is-active" if (pa == default_a and pb == default_b) else ""}" '
        f'data-preset-a="{html.escape(pa, quote=True)}" data-preset-b="{html.escape(pb, quote=True)}" '
        f'aria-pressed="{"true" if (pa == default_a and pb == default_b) else "false"}">{html.escape(plabel)}</button>'
        for pa, pb, plabel in COMPARE_PRESETS
        if pa in compare_dataset and pb in compare_dataset
    )

    select_options_a = "".join(
        f'<option value="{html.escape(sid, quote=True)}"{" selected" if sid == default_a else ""}>'
        f'{html.escape(item["label"])}</option>'
        for sid, item in compare_dataset.items()
    )
    select_options_b = "".join(
        f'<option value="{html.escape(sid, quote=True)}"{" selected" if sid == default_b else ""}>'
        f'{html.escape(item["label"])}</option>'
        for sid, item in compare_dataset.items()
    )

    # --- Section 2: 39-Service Index Table (Strictly Filtering Out Quarantined mesh-* Sections) ---
    staffing_rows = []
    for group in nav_data.get("groups", []):
        group_label = html.escape(str(group.get("label", "")))
        for unit in group.get("units", []):
            for sid in unit.get("service_ids", []):
                label = html.escape(service_labels.get(sid, sid))
                svc_index = out / "services" / sid / "index.html"
                service_cell = (
                    f'<a href="../services/{html.escape(sid, quote=True)}/index.html">{label}</a>'
                    if svc_index.is_file() else label
                )
                svc_content = content_services.get(sid, {})
                chapters = svc_content.get("chapters", {}) if isinstance(svc_content, dict) else {}
                staffing_ch = chapters.get("staffing", {}) if isinstance(chapters, dict) else {}
                role_sections = staffing_ch.get("role_sections") if isinstance(staffing_ch, dict) else None
                public_titles: list[str] = []
                if isinstance(role_sections, list):
                    for sec in role_sections:
                        if not isinstance(sec, dict):
                            continue
                        reqs = sec.get("requirements")
                        if not isinstance(reqs, list):
                            continue
                        pub_reqs = [r for r in reqs if isinstance(r, dict) and not _is_quarantined_requirement(r)]
                        if not pub_reqs:
                            continue
                        title_str = str(sec.get("title", "")).strip()
                        if title_str and title_str not in public_titles:
                            public_titles.append(title_str)

                if public_titles:
                    if len(public_titles) > 6:
                        roles_summary = html.escape("・".join(public_titles[:6])) + f"（ほか{len(public_titles) - 6}項目）"
                    else:
                        roles_summary = html.escape("・".join(public_titles))
                elif sid in VERIFIED_READER_ROLE_SUMMARIES:
                    roles_summary = html.escape(VERIFIED_READER_ROLE_SUMMARIES[sid])
                else:
                    roles_summary = "個別手引の人員基準・原典省令を参照"

                def ch_link(slug: str, text: str) -> str:
                    if (out / "handbook" / sid / f"{slug}.html").is_file():
                        return f'<a href="../handbook/{html.escape(sid, quote=True)}/{slug}.html">{text}</a>'
                    return "—"

                staffing_link = ch_link("staffing", "人員基準")
                ops_link = ch_link("operations", "運営基準")
                add_link = ch_link("additions", "加算")
                ded_link = ch_link("deductions", "減算")
                fee_cell = f"{add_link} / {ded_link}" if (add_link != "—" or ded_link != "—") else "—"
                staffing_rows.append(
                    f"<tr><td>{service_cell}</td><td>{group_label}</td>"
                    f"<td>{roles_summary}</td><td>{staffing_link}</td>"
                    f"<td>{ops_link}</td><td>{fee_cell}</td></tr>"
                )

    # --- Section 3: Cross-Service Guides ---
    guide_items = []
    if with_information:
        guides = (
            ("guide/shogu-kaizen/index.html", "介護職員等処遇改善加算", "区分・要件・届出・令和8年6月改定・公式PDF・Q&amp;A"),
            ("guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症", "義務化項目・減算要件・公式マニュアルPDF"),
            ("guide/life-productivity/index.html", "LIFE関連加算（ADL維持等加算等）・生産性向上", "BI評価・提出頻度・国保中央会移管・公式PDF"),
            ("guide/dementia-oral-nutrition/index.html", "認知症関連加算・研修／口腔・栄養", "基礎研修・チームケア・一体的取組・公式PDF"),
            ("guide/end-of-life-medical/index.html", "看取り介護・ターミナルケア・協力医療機関", "令和6年義務化・連携会議見直し・配置医師対応"),
            ("guide/care-management/index.html", "居宅介護支援・ケアマネジメント", "特定事業所加算・入退院連携・モニタリング"),
            ("fees/index.html", "通所介護の報酬DB", "通所介護の基本報酬・加算・減算の算定項目一覧"),
            ("fees/guidance/index.html", "通所介護の報酬案内", "算定上の留意事項の確認"),
        )
        for rel, title, desc in guides:
            if (out / rel).is_file():
                guide_items.append(
                    f'<li><a href="../{rel}"><strong>{title}</strong></a>'
                    f'<p>{desc}</p></li>'
                )

    # --- Section 4: Clean Revisions Table (100% Human-Readable Resolution, Zero Raw IDs) ---
    sources_map, chain_map, skeleton_map = _load_revision_lookups()
    today_iso = datetime.date.today().isoformat()
    events = []
    status_counts = {"all": 0, "current": 0, "upcoming": 0, "past": 0}

    for rel_path, category_label in AMENDMENT_SOURCES:
        event_file = ROOT / rel_path
        if not event_file.is_file():
            continue
        raw_events = json.loads(event_file.read_text(encoding="utf-8"))
        if not isinstance(raw_events, list):
            continue
        for item in raw_events:
            if not isinstance(item, dict):
                continue
            eff_from = str(item.get("effective_from", "")).strip()
            eff_to = str(item.get("effective_to", "")).strip()
            summary_text = str(item.get("summary", "")).strip()
            source_id = str(item.get("source_id", "")).strip()
            operation = str(item.get("operation", "")).strip()
            verification_raw = str(item.get("verification_status", "")).strip()

            source_info = sources_map.get(source_id)
            if not source_info:
                raise RuntimeError(f"Unresolved amendment source_id: {source_id}")
            source_title = str(source_info.get("title", "")).strip()
            source_url = str(source_info.get("url", "")).strip()

            chain_info = chain_map.get(source_id, {})
            issued_period = str(chain_info.get("issued_period", "")).strip() or "公式資料にて確認"

            raw_tids: list[str] = []
            if isinstance(item.get("target_node_id"), str) and item["target_node_id"]:
                raw_tids.append(item["target_node_id"])
            if isinstance(item.get("target_ids"), list):
                for t in item["target_ids"]:
                    if isinstance(t, str) and t and t not in raw_tids:
                        raw_tids.append(t)

            target_headings: list[str] = []
            service_scopes: list[str] = []
            for tid in raw_tids:
                skel = skeleton_map.get(tid)
                if not skel:
                    raise RuntimeError(f"Unresolved amendment target id: {tid}")
                t_title = str(skel.get("title", "")).strip()
                if t_title and t_title not in target_headings:
                    target_headings.append(t_title)
                s_scope = str(skel.get("service_scope", "")).strip()
                if s_scope and s_scope not in service_scopes:
                    service_scopes.append(s_scope)

            if len(target_headings) > 3:
                requirements_display = "・".join(target_headings[:3]) + f"（ほか{len(target_headings) - 3}項目）"
            else:
                requirements_display = "・".join(target_headings) if target_headings else "通所介護の関連項目"

            op_label = OPERATION_LABELS.get(operation, "改正")
            lead_heading = target_headings[0] if target_headings else category_label
            event_title = f"{lead_heading}（{category_label}・{op_label}）"
            target_service = "・".join(service_scopes) if service_scopes else "通所介護"
            transition_text = _extract_transition_text(eff_to, operation, summary_text)
            ver_label = VERIFICATION_STATUS_LABELS.get(verification_raw, "確認状況は原典参照")
            status_code, status_label = _classify_revision_status(eff_from, eff_to, today_iso)

            status_counts["all"] += 1
            status_counts[status_code] += 1

            events.append({
                "sort_date": eff_from,
                "sort_key": str(item.get("id", "")),
                "title": event_title,
                "status_code": status_code,
                "status_label": status_label,
                "effective_from": eff_from or "原典にて確認",
                "effective_to": eff_to,
                "issued_period": issued_period,
                "target_service": target_service,
                "requirements": requirements_display,
                "summary": summary_text,
                "transition": transition_text,
                "source_title": source_title,
                "source_url": source_url,
                "verification_label": ver_label,
            })

    events.sort(key=lambda e: (e["sort_date"], e["sort_key"]), reverse=True)
    revision_rows = []
    for ev in events:
        status_cls = f"rev-badge-{ev['status_code']}"
        eff_end_html = (
            f'<br><span class="rev-meta-sub">適用終了日：{html.escape(ev["effective_to"])}</span>'
            if ev["effective_to"] else ""
        )
        if ev["source_url"].startswith(("https://", "http://")):
            src_html = (
                f'<a href="{html.escape(ev["source_url"], quote=True)}" target="_blank" rel="noopener noreferrer">'
                f'{html.escape(ev["source_title"])}</a>'
            )
        else:
            src_html = html.escape(ev["source_title"])
        revision_rows.append(
            f'<tr data-rev-status="{html.escape(ev["status_code"], quote=True)}">'
            f'<td><span class="rev-badge {status_cls}">{html.escape(ev["status_label"])}</span>'
            f'<div class="rev-title">{html.escape(ev["title"])}</div></td>'
            f'<td><strong>適用開始：</strong>{html.escape(ev["effective_from"])}{eff_end_html}'
            f'<br><span class="rev-meta-sub">発出時期：{html.escape(ev["issued_period"])}</span></td>'
            f'<td><strong>{html.escape(ev["target_service"])}</strong>'
            f'<div class="rev-req-list">{html.escape(ev["requirements"])}</div></td>'
            f'<td><p class="rev-summary">{html.escape(ev["summary"])}</p>'
            f'<p class="rev-transition"><strong>経過措置：</strong>{html.escape(ev["transition"])}</p></td>'
            f'<td><div class="rev-source">{src_html}</div>'
            f'<span class="rev-ver-badge">{html.escape(ev["verification_label"])}</span></td>'
            f'</tr>'
        )

    revisions_tbody_html = "".join(revision_rows)
    # Fail-closed guard: ensure zero raw developer IDs leaked into the revisions table
    if re.search(r"\b(?:mhlw-|fee\.dayservice\.|fee-guidance\.dayservice\.|notice\.dayservice\.|rouki25\.)", revisions_tbody_html):
        raise RuntimeError("Raw developer ID leaked into public revisions table")

    compare_inline_css = (
        "<style>"
        ".cmp-presets{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 14px}"
        ".cmp-preset-btn,.rev-filter-btn{min-height:36px;padding:6px 12px;border:1px solid #8ea69a;border-radius:3px;background:#fbfdfc;color:#16263a;font-size:.86rem;font-weight:600;cursor:pointer}"
        ".cmp-preset-btn:hover,.rev-filter-btn:hover{background:#eaf2ed;border-color:#2b6754}"
        ".cmp-preset-btn[aria-pressed='true'],.rev-filter-btn[aria-pressed='true']{background:#16263a;border-color:#16263a;color:#fff}"
        ".cmp-controls{display:flex;flex-wrap:wrap;align-items:end;gap:10px 14px;margin:12px 0 14px;padding:12px 14px;border:1px solid #cfdcd4;border-radius:3px;background:#f7faf8}"
        ".cmp-controls label{display:grid;gap:4px;font-size:.84rem;font-weight:650;color:#23312b}"
        ".cmp-controls select{min-height:38px;padding:6px 10px;border:1px solid #6e8477;border-radius:3px;background:#fff;color:#16263a;font:inherit;font-size:.9rem}"
        ".cmp-diff-toggle{display:inline-flex!important;align-items:center;gap:6px;min-height:38px;padding:4px 6px;cursor:pointer}"
        ".cmp-copy-btn{min-height:38px;padding:6px 14px;border:1px solid #16263a;border-radius:3px;background:#16263a;color:#fff;font-size:.86rem;font-weight:600;cursor:pointer}"
        ".cmp-copy-btn:hover{background:#233a56}"
        ".cmp-status-bar{font-size:.86rem;color:#40554a;margin:6px 0 10px;min-height:1.4em}"
        ".cmp-legend{display:flex;flex-wrap:wrap;gap:6px 12px;margin:8px 0 12px;font-size:.82rem;color:#40554a;align-items:center}"
        ".cmp-badge,.rev-badge,.rev-ver-badge{display:inline-block;font-size:.76rem;font-weight:700;padding:2px 7px;border-radius:2px;line-height:1.35;letter-spacing:.02em;margin-bottom:4px}"
        ".cmp-badge-ok{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}"
        ".cmp-badge-unverified{background:#fff4db;color:#6c4507;border:1px solid #d9be82}"
        ".cmp-badge-missing{background:#fbeae8;color:#7a1c14;border:1px solid #d99b95}"
        ".cmp-badge-na,.cmp-badge-none{background:#f1f4f2;color:#3d4d45;border:1px solid #c3d1c9}"
        ".cmp-cell p{margin:2px 0 0;line-height:1.6}"
        ".cmp-cell-link{display:inline-block;margin-left:4px;font-weight:600;white-space:nowrap}"
        ".cmp-basis-row{font-size:.82rem;color:#40554a;margin:4px 0 10px}"
        ".rev-coverage-notice{border:1px solid #d9be82;border-left:4px solid #b45309;background:#fffbeb;color:#3b2504;padding:11px 14px;border-radius:0 3px 3px 0;margin:12px 0;font-size:.92rem;line-height:1.65}"
        ".rev-filter-bar{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}"
        ".rev-badge-current{background:#e2f0e8;color:#1b4d38;border:1px solid #9ec2ae}"
        ".rev-badge-upcoming{background:#e3eef9;color:#143e73;border:1px solid #96b7db}"
        ".rev-badge-past{background:#f1f4f2;color:#3d4d45;border:1px solid #c3d1c9}"
        ".rev-title{font-weight:700;color:#16263a;margin-top:3px;line-height:1.45}"
        ".rev-meta-sub{font-size:.82rem;color:#4a5d53}"
        ".rev-req-list{font-size:.85rem;color:#35473e;margin-top:4px;line-height:1.5}"
        ".rev-summary{margin:0 0 6px;line-height:1.6}"
        ".rev-transition{margin:0;font-size:.84rem;color:#40554a}"
        ".rev-source{margin-bottom:6px;line-height:1.5}"
        ".rev-ver-badge{background:#eef3f0;color:#2f443a;border:1px solid #c3d1c9}"
        "@media screen and (max-width:640px){.cmp-controls{flex-direction:column;align-items:stretch}.cmp-copy-btn{width:100%}}"
        "</style>"
    )

    compare_payload = json.dumps(
        {
            "dimensions": [{"key": k, "label": lbl} for k, lbl in COMPARE_DIMENSIONS],
            "services": compare_dataset,
            "defaultA": default_a,
            "defaultB": default_b,
        },
        ensure_ascii=False,
    ).replace("</", "<\\/")

    compare_script = (
        f'<script id="kaigo-compare-data" type="application/json">{compare_payload}</script>'
        '<script>(function(){'
        'var dataEl=document.getElementById("kaigo-compare-data");'
        'if(!dataEl)return;'
        'var payload=JSON.parse(dataEl.textContent||"{}");'
        'var dims=payload.dimensions||[];'
        'var svcs=payload.services||{};'
        'var selA=document.getElementById("compare-svc-a");'
        'var selB=document.getElementById("compare-svc-b");'
        'var diffBox=document.getElementById("compare-diff-only");'
        'var copyBtn=document.getElementById("compare-copy-url");'
        'var statusEl=document.getElementById("compare-status");'
        'var headA=document.getElementById("compare-col-a");'
        'var headB=document.getElementById("compare-col-b");'
        'var basisEl=document.getElementById("compare-basis");'
        'var tbody=document.getElementById("compare-diff-tbody");'
        'var presetBtns=Array.from(document.querySelectorAll(".cmp-preset-btn"));'
        'function esc(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}'
        'function badge(st){'
        'if(st==="verified")return "<span class=\\"cmp-badge cmp-badge-ok\\">検証済</span>";'
        'var m={"未確認":"cmp-badge-unverified","比較対象外":"cmp-badge-na","該当なし":"cmp-badge-none","データ未収載":"cmp-badge-missing"};'
        'return "<span class=\\"cmp-badge "+(m[st]||"cmp-badge-unverified")+"\\">"+esc(st)+"</span>";'
        '}'
        'function cellHtml(c){'
        'var lnk=(c.href&&c.linkLabel)?" <a class=\\"cmp-cell-link\\" href=\\""+esc(c.href)+"\\">"+esc(c.linkLabel)+"</a>":"";'
        'return "<div class=\\"cmp-cell\\">"+badge(c.state)+"<p>"+esc(c.text)+lnk+"</p></div>";'
        '}'
        'function syncUrl(a,b,diff){'
        'try{var u=new URL(location.href);u.searchParams.set("a",a);u.searchParams.set("b",b);'
        'if(diff)u.searchParams.set("diff","1");else u.searchParams.delete("diff");'
        'history.replaceState(null,"",u.toString());}catch(e){}'
        '}'
        'function render(){'
        'if(!selA||!selB||!tbody)return;'
        'var a=svcs[selA.value]?selA.value:payload.defaultA;'
        'var b=svcs[selB.value]?selB.value:payload.defaultB;'
        'var diff=!!(diffBox&&diffBox.checked);'
        'var sa=svcs[a],sb=svcs[b];'
        'if(headA)headA.innerHTML=sa.href?"<a href=\\""+esc(sa.href)+"\\">"+esc(sa.label)+"</a>":esc(sa.label);'
        'if(headB)headB.innerHTML=sb.href?"<a href=\\""+esc(sb.href)+"\\">"+esc(sb.label)+"</a>":esc(sb.label);'
        'if(basisEl)basisEl.textContent="参照データ："+sa.label+"（"+sa.sourceBasis+"） ／ "+sb.label+"（"+sb.sourceBasis+"）";'
        'var rows=[];var shown=0;'
        'dims.forEach(function(d){'
        'var ca=sa.dims[d.key],cb=sb.dims[d.key];'
        'var same=(ca.state===cb.state&&ca.text===cb.text);'
        'if(diff&&same)return;'
        'shown++;'
        'rows.push("<tr data-dim=\\""+esc(d.key)+"\\" data-same=\\""+(same?"true":"false")+"\\"><th scope=\\"row\\">"+esc(d.label)+"</th><td>"+cellHtml(ca)+"</td><td>"+cellHtml(cb)+"</td></tr>");'
        '});'
        'if(!rows.length){rows.push("<tr><td colspan=\\"3\\">選択した2サービス間で異なる要件はありません（「異なる要件のみ表示」を解除すると全11項目を表示します）。</td></tr>");}'
        'tbody.innerHTML=rows.join("");'
        'presetBtns.forEach(function(btn){'
        'var on=(btn.dataset.presetA===a&&btn.dataset.presetB===b);'
        'btn.setAttribute("aria-pressed",on?"true":"false");'
        'btn.classList.toggle("is-active",on);'
        '});'
        'if(statusEl){statusEl.textContent=sa.label+" と "+sb.label+" を比較中（"+shown+"/"+dims.length+"項目を表示"+(diff?"・差異のみ":"")+"）。";}'
        'syncUrl(a,b,diff);'
        '}'
        'try{var p=new URLSearchParams(location.search);'
        'var qa=p.get("a"),qb=p.get("b"),qd=p.get("diff");'
        'if(qa&&svcs[qa]&&selA)selA.value=qa;'
        'if(qb&&svcs[qb]&&selB)selB.value=qb;'
        'if(qd==="1"&&diffBox)diffBox.checked=true;'
        '}catch(e){}'
        'if(selA)selA.addEventListener("change",render);'
        'if(selB)selB.addEventListener("change",render);'
        'if(diffBox)diffBox.addEventListener("change",render);'
        'presetBtns.forEach(function(btn){btn.addEventListener("click",function(){'
        'if(selA)selA.value=btn.dataset.presetA;if(selB)selB.value=btn.dataset.presetB;render();});});'
        'if(copyBtn){copyBtn.addEventListener("click",async function(){'
        'render();'
        'var url=location.href;'
        'try{'
        'if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(url);}'
        'else{var ta=document.createElement("textarea");ta.value=url;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.top="-10000px";document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();}'
        'if(statusEl)statusEl.textContent="比較URLをコピーしました："+url;'
        '}catch(e){if(statusEl)statusEl.textContent="URLをコピーできませんでした。アドレスバーから共有してください。";}'
        '});}'
        'render();'
        'var revBtns=Array.from(document.querySelectorAll(".rev-filter-btn"));'
        'var revRows=Array.from(document.querySelectorAll("#revisions-tbody tr[data-rev-status]"));'
        'var revStatus=document.getElementById("revisions-filter-status");'
        'revBtns.forEach(function(btn){btn.addEventListener("click",function(){'
        'var f=btn.dataset.revFilter||"all";var cnt=0;'
        'revRows.forEach(function(tr){var ok=(f==="all"||tr.dataset.revStatus===f);tr.hidden=!ok;if(ok)cnt++;});'
        'revBtns.forEach(function(b){b.setAttribute("aria-pressed",b===btn?"true":"false");});'
        'if(revStatus)revStatus.textContent=cnt+"件の改正イベントを表示中。";'
        '});});'
        '})();</script>'
    )

    svc_a_header = (
        f'<a href="{html.escape(svc_a_data["href"], quote=True)}">{html.escape(svc_a_data["label"])}</a>'
        if svc_a_data["href"] else html.escape(svc_a_data["label"])
    )
    svc_b_header = (
        f'<a href="{html.escape(svc_b_data["href"], quote=True)}">{html.escape(svc_b_data["label"])}</a>'
        if svc_b_data["href"] else html.escape(svc_b_data["label"])
    )

    body = (
        compare_inline_css
        + '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a></p>'
        '<h1>法人本部・管理者向け 横断比較・制度改正ハブ</h1>'
        '<p class="home-intro">検証済みデータに基づくサービス間の制度要件横並び比較、全39サービスの手引・基準索引一覧、共通横断ガイド、および通所介護の制度・通知改正履歴を確認できます。</p>'
        '<nav class="handbook-inline-links" aria-label="ページ内目次">'
        '<a href="#service-diff-compare">1. 制度要件 横並び比較（検証済みデータ対象）</a>'
        '<a href="#staffing-compare">2. 39サービス別 手引・基準索引一覧</a>'
        '<a href="#ops-guides">3. 加算・減算・運営指導の横断ガイド</a>'
        '<a href="#revisions">4. 制度改正・通知改正の適用時期一覧</a>'
        '</nav>'
        '<section id="service-diff-compare">'
        '<h2>1. 制度要件 横並び比較（検証済みデータ対象）</h2>'
        '<p class="meta">本表は、本サイトの公開済み手引データ・検証済み人員基準リーダー（17サービス）および収載状況マトリクスのみを根拠に11項目を横並び比較します。未整備・未確認の項目は推測せず「未確認」「比較対象外」「該当なし」「データ未収載」を明示します。</p>'
        '<div class="cmp-legend" aria-label="状態の凡例">'
        '<span>状態凡例：</span>'
        '<span class="cmp-badge cmp-badge-ok">検証済</span><span>一次資料・検証済リーダーに基づく整理</span>'
        '<span class="cmp-badge cmp-badge-unverified">未確認</span><span>原典精査前</span>'
        '<span class="cmp-badge cmp-badge-na">比較対象外</span><span>構造上比較対象外</span>'
        '<span class="cmp-badge cmp-badge-none">該当なし</span><span>該当規定なし</span>'
        '<span class="cmp-badge cmp-badge-missing">データ未収載</span><span>該当資料が未整備</span>'
        '</div>'
        '<div class="cmp-presets" role="group" aria-label="代表的な比較プリセット">' + preset_buttons_html + '</div>'
        '<div class="cmp-controls">'
        '<label for="compare-svc-a">比較サービスA<select id="compare-svc-a">' + select_options_a + '</select></label>'
        '<label for="compare-svc-b">比較サービスB<select id="compare-svc-b">' + select_options_b + '</select></label>'
        '<label class="cmp-diff-toggle" for="compare-diff-only"><input id="compare-diff-only" type="checkbox">異なる要件のみ表示</label>'
        '<button type="button" id="compare-copy-url" class="cmp-copy-btn">比較URLをコピー</button>'
        '</div>'
        '<p id="compare-status" class="cmp-status-bar" role="status" aria-live="polite">通所介護 と 地域密着型通所介護 を比較中（11/11項目を表示）。</p>'
        f'<p id="compare-basis" class="cmp-basis-row">参照データ：{html.escape(svc_a_data["label"])}（{html.escape(svc_a_data["sourceBasis"])}） ／ {html.escape(svc_b_data["label"])}（{html.escape(svc_b_data["sourceBasis"])}）</p>'
        '<noscript><p class="meta">※JavaScript無効時は代表ペア（通所介護 vs 地域密着型通所介護）の全11項目を表示しています。</p></noscript>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>検証済みデータ対象のサービス間 制度要件11項目比較</caption>'
        f'<thead><tr><th scope="col">比較項目</th><th scope="col" id="compare-col-a">{svc_a_header}</th><th scope="col" id="compare-col-b">{svc_b_header}</th></tr></thead>'
        '<tbody id="compare-diff-tbody">' + "".join(static_diff_rows) + '</tbody></table></div>'
        '</section>'
        '<section id="staffing-compare">'
        '<h2>2. 39サービス別 手引・基準索引一覧</h2>'
        '<p class="meta">※こちらは全39サービスの各手引・章への索引一覧です（上の制度要件横並び比較とは分離しています）。未審査・隔離対象データは掲載せず、公開済み手引および検証済み人員基準リーダーがあるサービスのみ職種要約を表示しています。実際の配置基準・兼務可否・自治体条例は必ず各サービス手引の原典および指定権者にご確認ください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>全39サービスの人員基準・運営基準・加算減算 手引索引一覧</caption>'
        '<thead><tr><th scope="col">サービス名</th><th scope="col">区分</th><th scope="col">確認済みの配置職種・要点</th><th scope="col">人員基準</th><th scope="col">運営基準</th><th scope="col">加算・減算</th></tr></thead>'
        '<tbody>' + "".join(staffing_rows) + '</tbody></table></div>'
        '</section>'
        '<section id="ops-guides">'
        '<h2>3. 加算・減算・運営指導の横断ガイド一覧</h2>'
        + ('<nav class="home-actions" aria-label="横断ガイド一覧"><ul>' + "".join(guide_items) + '</ul></nav>' if guide_items else '')
        + '<h3>運営指導チェックリストの使い方</h3>'
        '<p>各サービス手引の章末にある確認チェックリストは、チェック状態が端末のブラウザに自動保存されます。'
        'また、各章の「この章のページを印刷・PDF保存」ボタンからA4形式で印刷・PDF出力できるため、運営指導前の自己点検や法人内監査の記録として活用できます。</p>'
        '</section>'
        '<section id="revisions">'
        '<h2>4. 制度改正・通知改正の適用時期一覧</h2>'
        f'<div class="rev-coverage-notice" role="note"><strong>収載範囲の明記：</strong>現在この一覧に収録している改正イベントは通所介護（{len(events)}件）のみであり、介護保険制度全体の改正を網羅していません。他サービスの改正・最新の厚生労働省告示・通知・介護保険最新情報および自治体の案内は、必ず原典・指定権者でご確認ください。</div>'
        '<p class="meta">※「適用開始日（制度上の施行日）」「発出時期（公式資料の公表時期）」「サイト更新日」は異なる概念のため分離して記載しています。経過措置はデータ台帳に明記がある場合のみ記載し、それ以外は「原典にて確認」としています。</p>'
        '<div class="rev-filter-bar" role="group" aria-label="適用区分で絞り込む">'
        f'<button type="button" class="rev-filter-btn" data-rev-filter="all" aria-pressed="true">すべて（{status_counts["all"]}件）</button>'
        f'<button type="button" class="rev-filter-btn" data-rev-filter="current" aria-pressed="false">現行適用（{status_counts["current"]}件）</button>'
        f'<button type="button" class="rev-filter-btn" data-rev-filter="upcoming" aria-pressed="false">今後適用（{status_counts["upcoming"]}件）</button>'
        f'<button type="button" class="rev-filter-btn" data-rev-filter="past" aria-pressed="false">過去規定（{status_counts["past"]}件）</button>'
        '</div>'
        f'<p id="revisions-filter-status" class="cmp-status-bar" role="status" aria-live="polite">{status_counts["all"]}件の改正イベントを表示中。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>通所介護に関する制度改正・通知改正イベント一覧（26件）</caption>'
        '<thead><tr>'
        '<th scope="col">改正内容の名称・適用区分</th>'
        '<th scope="col">適用開始日・発出時期</th>'
        '<th scope="col">対象サービス・改正された要件</th>'
        '<th scope="col">事業者が確認すべき事項・経過措置</th>'
        '<th scope="col">公式資料名・確認状態</th>'
        '</tr></thead>'
        '<tbody id="revisions-tbody">' + revisions_tbody_html + '</tbody></table></div>'
        '</section>'
        '</article>'
        + compare_script
    )
    compare_dir = out / "compare"
    compare_dir.mkdir(parents=True, exist_ok=True)
    compare_path = compare_dir / "index.html"
    compare_path.write_text(
        handbook.pilot.html_page(
            "法人本部・管理者向け 横断比較・制度改正ハブ",
            body,
            "../styles.css",
            description="検証済みデータに基づくサービス間の制度要件横並び比較、全39サービスの手引索引一覧、加算・減算・運営指導の横断ガイド、通所介護の制度・通知改正一覧。",
        ),
        encoding="utf-8",
    )
    return compare_path


def _build_frontline_page(out: Path, with_information: bool) -> Path:
    def _opt_link(rel: str, label: str, query: str = "") -> str:
        if not (out / rel).is_file():
            return ""
        href = f"../{rel}{query}"
        return f'<li><a href="{html.escape(href, quote=True)}">{html.escape(label)}</a></li>'

    categories = [
        (
            "cat-incident",
            "1. 事故・緊急時対応",
            "事故発生時の対応・事故報告・連絡・記録",
            [
                _opt_link("guide/safety-compliance/index.html", "BCP・虐待防止・身体拘束・感染症（横断ガイド）"),
                _opt_link("guide/end-of-life-medical/index.html", "看取り・急変・協力医療機関の連携ガイド"),
                _opt_link("handbook/dayservice/incident-and-infection.html", "通所介護：事故・感染症対応（第8章）"),
                _opt_link("handbook/homevisit/incident-and-infection.html", "訪問介護：事故・感染症対応（第8章）"),
                _opt_link("handbook/dayservice/business-continuity.html", "通所介護：業務継続計画・非常災害（第9章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「緊急時」を検索（74件規模）", "?q=%E7%B7%8A%E6%80%A5%E6%99%82"),
                _opt_link("databases/search/qa.html", "国Q&Aで「事故」を検索", "?q=%E4%BA%8B%E6%95%85"),
            ],
            "自治体ルール注意：事故報告書の様式・報告対象範囲・提出期限（例：発生後○日以内等）は指定権者・保険者である自治体ごとに異なります。必ず所管自治体の要領を確認してください。また、ヒヤリハット・転倒・誤嚥の現場手順は国Q&A件数が少ないため、基準省令の枠組みと法人マニュアルを併用してください。",
        ),
        (
            "cat-restraint",
            "2. 身体拘束・虐待防止",
            "原則と例外（切迫性・非代替性・一時性）・必要な記録・委員会・研修",
            [
                _opt_link("guide/safety-compliance/index.html", "身体拘束廃止・高齢者虐待防止の義務措置と減算ガイド"),
                _opt_link("handbook/dayservice/safeguarding.html", "通所介護：権利擁護・虐待防止・身体拘束（第7章）"),
                _opt_link("handbook/homevisit/safeguarding.html", "訪問介護：権利擁護・虐待防止・身体拘束（第7章）"),
                _opt_link("handbook/elderly-welfare-facility/safeguarding.html", "特養：権利擁護・身体拘束廃止（第7章）"),
                _opt_link("handbook/dayservice/deductions.html", "未実施減算の確認（通所介護・減算章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「身体拘束」を検索", "?q=%E8%BA%AB%E4%BD%93%E6%8B%98%E6%9D%9F"),
                _opt_link("databases/search/qa.html", "国Q&Aで「虐待」を検索", "?q=%E8%99%90%E5%BE%85"),
            ],
            "薄層領域の明記：カスタマーハラスメント・職場ハラスメント対策は本サイトの国Q&Aコーパスに該当件数が0件です。ハラスメント対策は基準省令の運営基準（勤務体制の確保等）および厚生労働省マニュアルで確認してください。",
        ),
        (
            "cat-infection",
            "3. 感染症・衛生管理",
            "感染症対策・委員会・指針・研修・訓練・BCP",
            [
                _opt_link("guide/safety-compliance/index.html", "感染症対策・BCP・減算・厚労省公式マニュアルPDF一覧"),
                _opt_link("handbook/dayservice/incident-and-infection.html", "通所介護：衛生管理・感染症対策（第8章）"),
                _opt_link("handbook/dayservice/business-continuity.html", "通所介護：業務継続計画（BCP）（第9章）"),
                _opt_link("handbook/dayservice/equipment.html", "通所介護：設備・衛生関連基準（第4章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「感染症」を検索", "?q=%E6%84%9F%E6%9F%93%E7%97%87"),
                _opt_link("databases/search/qa.html", "国Q&Aで「BCP」を検索", "?q=BCP"),
            ],
            "薄層領域の明記：食中毒・インフルエンザ等の個別Q&Aは件数が限られており、具体的な手洗い・PPE着脱等の衛生手順は法令コーパス外です。横断ガイドから厚生労働省の公式感染対策マニュアルPDFを参照してください。",
        ),
        (
            "cat-records",
            "4. 介護記録・計画書",
            "計画書の作成・説明・同意・交付・記録の保存期間・電磁的記録",
            [
                _opt_link("guide/care-management/index.html", "居宅介護支援・ケアプラン・モニタリングガイド"),
                _opt_link("guide/life-productivity/index.html", "LIFE提出・Barthel Index評価・生産性向上ガイド"),
                _opt_link("handbook/dayservice/records.html", "通所介護：記録・情報管理（第6章）"),
                _opt_link("handbook/homevisit/records.html", "訪問介護：記録・情報管理（第6章）"),
                _opt_link("handbook/dayservice/operations.html", "通所介護：計画作成・運営基準（第5章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「計画書」を検索", "?q=%E8%A8%88%E7%94%BB%E6%9B%B8"),
                _opt_link("databases/search/qa.html", "国Q&Aで「記録」を検索", "?q=%E8%A8%98%E9%8C%B2"),
                _opt_link("databases/search/qa.html", "国Q&Aで「電磁的」を検索", "?q=%E9%9B%BB%E7%A3%81%E7%9A%84"),
            ],
            "自治体ルール注意：国の基準省令では介護記録・計画書等の保存期間は「完結の日から2年間」ですが、多くの自治体条例では5年間と定められています。必ず所管自治体の条例を確認してください。電磁的記録の運用細則も自治体案内を確認してください。",
        ),
        (
            "cat-family",
            "5. 利用者・家族への対応",
            "重要事項説明・同意・苦情処理・秘密保持・個人情報保護",
            [
                _opt_link("guide/care-management/index.html", "ケアマネジメント・利用者説明・連携ガイド"),
                _opt_link("guide/end-of-life-medical/index.html", "看取り・ACP・家族への説明と同意ガイド"),
                _opt_link("handbook/dayservice/operations.html", "通所介護：重要事項説明・苦情処理・秘密保持（第5章）"),
                _opt_link("handbook/homevisit/operations.html", "訪問介護：重要事項説明・苦情処理・秘密保持（第5章）"),
                _opt_link("handbook/dayservice/safeguarding.html", "通所介護：権利擁護・利用者対応（第7章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「同意」を検索", "?q=%E5%90%8C%E6%84%8F"),
                _opt_link("databases/search/qa.html", "国Q&Aで「重要事項」を検索", "?q=%E9%87%8D%E8%A6%81%E4%BA%8B%E9%A0%85"),
            ],
            "薄層領域の明記：苦情処理（国Q&A 1件）や秘密保持・個人情報保護（国Q&A 1〜13件）はQ&Aの収録件数がごく少ない領域です。Q&Aだけで判断せず、各サービス手引の「運営基準」「権利擁護」章に掲載された基準省令本文を確認してください。",
        ),
        (
            "cat-training",
            "6. 職員の資格・研修",
            "配置職種の資格要件・法定研修・認知症介護基礎研修・キャリアパス",
            [
                _opt_link("guide/dementia-oral-nutrition/index.html", "認知症介護基礎研修・認知症関連加算ガイド"),
                _opt_link("guide/shogu-kaizen/index.html", "処遇改善加算・キャリアパス要件・研修計画ガイド"),
                _opt_link("guide/safety-compliance/index.html", "法定研修（虐待防止・身体拘束・感染症・BCP）の整理"),
                _opt_link("compare/index.html#service-diff-compare", "サービス別の資格要件・研修 横並び比較"),
                _opt_link("handbook/dayservice/staffing.html", "通所介護：職種別資格要件（第3章）"),
                _opt_link("handbook/homevisit/staffing.html", "訪問介護：訪問介護員・サ責の資格要件（第3章）"),
                _opt_link("databases/search/qa.html", "国Q&Aで「認知症介護基礎研修」を検索", "?q=%E8%AA%8D%E7%9F%A5%E7%97%87%E4%BB%8B%E8%AD%B7%E5%9F%BA%E7%A4%8E%E7%A0%94%E4%BF%AE"),
                _opt_link("databases/search/qa.html", "国Q&Aで「研修」を検索", "?q=%E7%A0%94%E4%BF%AE"),
            ],
            "薄層領域・自治体ルール注意：初任者研修・実務者研修の個別Q&Aは件数が限定的であり、無資格者向け法定研修の年間スケジュールや旧資格の読み替え・経過措置はサービス種別と指定権者ごとに確認が必要です。",
        ),
    ]

    nav_links = []
    cards_html = []
    for cid, title, subtitle, links, caution in categories:
        active = "".join(lnk for lnk in links if lnk)
        nav_links.append(f'<a href="#{cid}">{html.escape(title)}</a>')
        cards_html.append(
            f'<section id="{cid}" class="frontline-card">'
            f'<h2>{html.escape(title)}</h2>'
            f'<p class="frontline-sub">{html.escape(subtitle)}</p>'
            f'<ul class="frontline-links">{active}</ul>'
            f'<p class="frontline-caution">{html.escape(caution)}</p>'
            f'</section>'
        )

    quick_services = (
        ("dayservice", "通所介護"),
        ("homevisit", "訪問介護"),
        ("elderly-welfare-facility", "特別養護老人ホーム（特養）"),
        ("elderly-health-facility", "介護老人保健施設（老健）"),
        ("dementia-group-home", "認知症対応型共同生活介護（GH）"),
        ("small-scale-multifunctional", "小規模多機能型居宅介護"),
    )
    quick_rows = []
    for sid, slabel in quick_services:
        def _svc_ch(slug: str, text: str) -> str:
            if (out / "handbook" / sid / f"{slug}.html").is_file():
                return f'<a href="../handbook/{sid}/{slug}.html">{text}</a>'
            return "—"

        svc_link = (
            f'<a href="../services/{sid}/index.html">{html.escape(slabel)}</a>'
            if (out / "services" / sid / "index.html").is_file() else html.escape(slabel)
        )
        quick_rows.append(
            f'<tr><th scope="row">{svc_link}</th>'
            f'<td>{_svc_ch("incident-and-infection", "事故・感染症")}</td>'
            f'<td>{_svc_ch("safeguarding", "権利擁護・拘束")}</td>'
            f'<td>{_svc_ch("records", "記録・保存")}</td>'
            f'<td>{_svc_ch("operations", "運営・説明")}</td>'
            f'<td>{_svc_ch("staffing", "人員・資格")}</td></tr>'
        )

    frontline_css = (
        "<style>"
        ".frontline-grid{display:grid;grid-template-columns:1fr;gap:14px;margin:16px 0 24px}"
        "@media screen and (min-width:760px){.frontline-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}"
        ".frontline-card{padding:14px 16px;border:1px solid #cfdcd4;border-top:3px solid #2b6754;border-radius:3px;background:#fbfdfc}"
        ".frontline-card h2{margin:0 0 6px;padding:0;border:0;font-size:1.12rem;color:#16263a}"
        ".frontline-sub{margin:0 0 10px;font-size:.88rem;color:#40554a}"
        ".frontline-links{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:4px}"
        ".frontline-links li{border-bottom:1px solid #e3ebe6;padding:2px 0}"
        ".frontline-links li:last-child{border-bottom:0}"
        ".frontline-links a{display:inline-flex;align-items:center;min-height:36px;color:#174c92;font-weight:600;text-decoration:underline;text-underline-offset:.16em}"
        ".frontline-caution{margin:0;padding:9px 11px;border-left:3px solid #b45309;background:#fffbeb;color:#3b2504;font-size:.84rem;line-height:1.6;border-radius:0 2px 2px 0}"
        "</style>"
    )

    body = (
        frontline_css
        + '<article class="handbook-page">'
        '<p><a href="../index.html">← 介護のきまり事典トップへ戻る</a></p>'
        '<h1>日々の介護業務から探す（現場職員向けハブ）</h1>'
        '<p class="home-intro">現場でよく確認が必要になる6つの業務テーマから、国の基準省令を整理した各サービス手引・横断ガイド・国Q&amp;Aへ直接移動できます。自治体条例で基準が上乗せされる項目や、国Q&amp;Aが少ない領域もあわせて明記しています。</p>'
        '<nav class="handbook-inline-links" aria-label="6つの業務カテゴリ">' + "".join(nav_links) + '</nav>'
        '<div class="frontline-grid">' + "".join(cards_html) + '</div>'
        '<section id="frontline-service-chapters">'
        '<h2>主要サービスの現場向け章クイックリンク</h2>'
        '<p class="meta">上記6カテゴリに対応する各サービス手引の該当章へ直接開けます。他サービスは<a href="../index.html">全39サービス一覧</a>から選択してください。</p>'
        '<div class="compare-table-wrap"><table class="compare-table">'
        '<caption>主要6サービスの現場実務関連章クイックリンク</caption>'
        '<thead><tr>'
        '<th scope="col">サービス名</th>'
        '<th scope="col">事故・感染症</th>'
        '<th scope="col">身体拘束・虐待</th>'
        '<th scope="col">記録・保存</th>'
        '<th scope="col">運営・説明・苦情</th>'
        '<th scope="col">資格・人員</th>'
        '</tr></thead>'
        '<tbody>' + "".join(quick_rows) + '</tbody></table></div>'
        '</section>'
        '</article>'
    )

    frontline_dir = out / "frontline"
    frontline_dir.mkdir(parents=True, exist_ok=True)
    frontline_path = frontline_dir / "index.html"
    frontline_path.write_text(
        handbook.pilot.html_page(
            "日々の介護業務から探す（現場職員向けハブ）",
            body,
            "../styles.css",
            description="事故・緊急時対応、身体拘束・虐待防止、感染症・衛生管理、介護記録・計画書、利用者・家族対応、職員の資格・研修の6分野から基準・ガイド・国Q&Aを探せる現場職員向けハブ。",
        ),
        encoding="utf-8",
    )
    return frontline_path


def integrate(handbook_dir: Path, search_dir: Path, *, with_information: bool = False) -> dict:
    out = _outside_source(handbook_dir)
    source = _outside_source(search_dir)
    if out == source or out in source.parents or source in out.parents:
        raise RuntimeError("Pilot directories must be separate")
    if not (out / "index.html").is_file() or not (out / "handbook").is_dir():
        raise RuntimeError("Incomplete handbook experiment")
    entries = list(source.iterdir())
    detail_dirs = {p.name for p in entries if p.is_dir()}
    if detail_dirs - {"qa-details", "legal"} or any(p.is_symlink() for p in source.rglob("*")):
        raise RuntimeError("Unexpected file or link in search experiment")
    if any(not p.is_dir() and (not p.is_file() or
           (p.name not in STATIC_FILES and p.name not in {"styles.css", "print.js", "guides.json"}
            and not re.fullmatch(r"service-[a-z0-9-]+\.json", p.name))) for p in entries):
        raise RuntimeError("Unexpected file or link in search experiment")
    services = json.loads((source / "services.json").read_text(encoding="utf-8"))
    if not isinstance(services, list) or not services:
        raise RuntimeError("Missing search service manifest")
    service_files = []
    for item in services:
        sid, file = item.get("id"), item.get("file")
        if not isinstance(sid, str) or not re.fullmatch(r"[a-z0-9-]+", sid) or file != f"service-{sid}.json":
            raise RuntimeError("Invalid search service manifest")
        service_files.append(file)
    if len(set(service_files)) != len(service_files):
        raise RuntimeError("Duplicate search service files")
    qa_options = json.loads((source / "qa-options.json").read_text(encoding="utf-8"))
    if not isinstance(qa_options, list) or any(
        not isinstance(item, list) or len(item) != 2 or
        not all(isinstance(value, str) for value in item) for item in qa_options
    ):
        raise RuntimeError("Invalid Q&A service options")
    expected = STATIC_FILES | set(service_files) | ({"styles.css", "print.js"} if detail_dirs else set()) | ({"guides.json"} if (source / "guides.json").is_file() else set())
    actual = {p.name for p in entries if p.is_file()}
    if actual != expected:
        raise RuntimeError("Unexpected file or link in search experiment")
    raw_core = (source / "core.json").read_bytes()
    try:
        with gzip.open(source / "core.json.gz", "rb") as stream:
            inflated = stream.read(len(raw_core) + 1)
    except (OSError, EOFError) as error:
        raise RuntimeError("Invalid compressed search dataset") from error
    if inflated != raw_core:
        raise RuntimeError("Compressed search dataset does not match the scanned original")
    raw_qa = (source / "qa.json").read_bytes()
    try:
        with gzip.open(source / "qa.json.gz", "rb") as stream:
            inflated_qa = stream.read(len(raw_qa) + 1)
    except (OSError, EOFError) as error:
        raise RuntimeError("Invalid compressed Q&A dataset") from error
    if inflated_qa != raw_qa:
        raise RuntimeError("Compressed Q&A dataset does not match the scanned original")
    core_groups = decode_search_dataset(json.loads(raw_core.decode("utf-8")))
    if not isinstance(core_groups, dict) or set(core_groups) != CORE_GROUPS:
        raise RuntimeError("Unexpected core search dataset groups")
    qa_groups = decode_search_dataset(json.loads(raw_qa.decode("utf-8")))
    if not isinstance(qa_groups, dict) or set(qa_groups) != QA_GROUPS:
        raise RuntimeError("Unexpected Q&A search dataset groups")
    nested_expected = set()
    if "qa-details" in detail_dirs:
        rows = qa_groups["qa"]
        ids = {qa_details.safe_id(row["id"]) for row in rows}
        direct = json.loads((ROOT / "data/qa-direct-evidence.json").read_text(encoding="utf-8"))
        for alias, item in direct.items():
            if (item.get("corpus_id") or alias) in ids:
                ids.add(qa_details.safe_id(alias))
        for identifier in ids:
            for name in ("index.html", "reader.html"):
                nested_expected.add(f"qa-details/{identifier}/{name}")
    if "legal" in detail_dirs:
        routes, _ = legal_details.collect_routes(source)
        nested_expected.update(legal_details.local_path(key) for key in routes)
    nested_actual = {str(p.relative_to(source)) for name in detail_dirs
                     for p in (source / name).rglob("*") if p.is_file()}
    if nested_actual != nested_expected:
        raise RuntimeError("Missing or unexpected detail page")
    expected_dirs = set()
    for name in nested_expected:
        parent = Path(name).parent
        while str(parent) != ".":
            expected_dirs.add(str(parent))
            parent = parent.parent
    actual_dirs = {str(p.relative_to(source)) for p in source.rglob("*") if p.is_dir()}
    if actual_dirs != expected_dirs:
        raise RuntimeError("Unexpected detail directory")
    for name, marker, directory in [
        ("qa.html", "kaigo-qa-local-details", "qa-details"),
        ("index.html", "kaigo-legal-local-details", "legal"),
    ]:
        count = (source / name).read_text(encoding="utf-8").count(marker)
        if count != (1 if directory in detail_dirs else 0):
            raise RuntimeError("Detail navigation does not match available pages")
    if detail_dirs:
        styles = (source / "styles.css").read_text(encoding="utf-8")
        expected_styles = handbook.pilot.STYLES + "\n" + (
            "." + qa_details.PRELINE + "{white-space:pre-line}\n" if "qa-details" in detail_dirs else ""
        )
        if styles != expected_styles or (source / "print.js").read_text(encoding="utf-8") != handbook.pilot.PRINT_JS:
            raise RuntimeError("Unexpected detail styles or script")
    existing = list(out.rglob("*"))
    if any(p.is_symlink() for p in existing):
        raise RuntimeError("Symbolic link in handbook experiment")
    search_files = [source / name for name in expected] + [source / name for name in nested_expected]
    scanned = [p for p in existing if p.is_file()] + search_files
    for file in scanned:
        data = file.read_bytes()
        if any(pattern.search(data) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material detected in private pilot")
    datasets_to_validate = [("core.json", CORE_GROUPS), ("qa.json", QA_GROUPS), *((name, GROUPS) for name in service_files)]
    for name, expected_groups in datasets_to_validate:
        groups = decode_search_dataset(json.loads((source / name).read_text(encoding="utf-8")))
        if not isinstance(groups, dict) or set(groups) != expected_groups:
            raise RuntimeError("Unexpected search dataset groups")
        for rows in groups.values():
            if not isinstance(rows, list):
                raise RuntimeError("Unexpected search rows")
            for row in rows:
                if not isinstance(row, dict) or not set(row).issubset(ROW_FIELDS):
                    raise RuntimeError("Unexpected search record field")
                href = row.get("href")
                if not isinstance(href, str) or not href.startswith("/") or href.startswith("//") or "\\" in href:
                    raise RuntimeError("Invalid search destination")
                if not isinstance(row.get("fields"), list) or any(
                    not isinstance(field, dict) or set(field) != {"value", "weight"}
                    or not isinstance(field["value"], str) or not isinstance(field["weight"], (int, float))
                    for field in row["fields"]
                ):
                    raise RuntimeError("Unexpected search field structure")
    target = out / "databases/search"
    if target.exists():
        raise RuntimeError("Integrated search directory already exists")
    target.mkdir(parents=True)
    for name in sorted(expected | nested_expected):
        destination = target / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, destination)
    # The original prebuild tests exercise integrate() before .next exists.
    # Only post-build pilots opt into extracting validated prerendered pages.
    information_report = information.add_pages(out) if with_information else {
        "pages": 0, "bytes": 0, "routes": [],
    }
    fee_report = fee_details.add_pages(out) if with_information else {
        "pages": 0, "bytes": 0, "source_links": 0, "routes": [],
    }
    # The information pages did not exist during the first source-data scan.
    # Scan every newly generated page before reporting any private safety pass.
    if with_information:
        for name in information.PAGES:
            added = out / name / "index.html"
            if not added.is_file() or added.is_symlink():
                raise RuntimeError("Missing or symbolic-link reader page")
            data = added.read_bytes()
            if any(pattern.search(data) for pattern in SECRET_PATTERNS):
                raise RuntimeError("Secret-like material in reader information page")
            scanned.append(added)
        for row in fee_report["routes"]:
            added = out / "fees" / row["slug"] / "index.html"
            if not added.is_file() or added.is_symlink():
                raise RuntimeError("Missing or symbolic-link public fee detail")
            if any(pattern.search(added.read_bytes()) for pattern in SECRET_PATTERNS):
                raise RuntimeError("Secret-like material in fee detail")
            scanned.append(added)
        compare_page = _build_compare_page(out, with_information=True)
        if not compare_page.is_file() or compare_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link compare page")
        if any(pattern.search(compare_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in compare page")
        scanned.append(compare_page)
        frontline_page = _build_frontline_page(out, with_information=True)
        if not frontline_page.is_file() or frontline_page.is_symlink():
            raise RuntimeError("Missing or symbolic-link frontline page")
        if any(pattern.search(frontline_page.read_bytes()) for pattern in SECRET_PATTERNS):
            raise RuntimeError("Secret-like material in frontline page")
        scanned.append(frontline_page)
    root_page = out / "index.html"
    text = root_page.read_text(encoding="utf-8")
    if text.count("</article>") != 1:
        raise RuntimeError("Unexpected handbook index structure")
    has_legislation = (out / "legislation" / "index.html").is_file()
    db_index_items = [
        '<li><a href="./search/index.html">制度DBを横断検索する</a><p>介護保険法・基準省令・通知・国Q&amp;A・一単位単価などを横断検索します。</p></li>',
        '<li><a href="./search/qa.html">国Q&amp;Aを探す</a><p>厚生労働省の介護保険最新情報・Q&amp;Aを検索します。</p></li>',
    ]
    if has_legislation:
        db_index_items.append('<li><a href="../legislation/index.html">法令等を条文順で読む</a><p>介護保険法・基準省令・通知・報酬基準をサービス別に絞り込んで閲覧します。</p></li>')
    if with_information:
        db_index_items.append('<li><a href="../compare/index.html">法人本部・管理者向け 横断比較・制度改正ハブ</a><p>検証済みデータによるサービス間の制度要件横並び比較、全39サービス索引、制度・通知改正一覧を確認します。</p></li>')
        db_index_items.append('<li><a href="../frontline/index.html">日々の介護業務から探す（現場職員向けハブ）</a><p>事故・身体拘束・感染症・記録・家族対応・研修の6分野から基準・ガイド・国Q&amp;Aを探します。</p></li>')
        db_index_items.append('<li><a href="../fees/index.html">通所介護の報酬DB</a><p>通所介護の報酬基準・算定項目を確認します。</p></li>')
        db_index_items.append('<li><a href="../fees/guidance/index.html">通所介護の報酬案内</a><p>算定上の留意事項を確認します。</p></li>')
        db_index_items.append('<li><a href="../sources/index.html">公式資料と出典</a><p>収載している公式資料の台帳と確認範囲を確認します。</p></li>')
    db_index_body = (
        '<article class="handbook-page"><p><a href="../index.html">← サービス別手引へ戻る</a></p>'
        '<h1>制度DBの入口</h1>'
        '<p class="home-intro">法令・基準省令・解釈通知・国Q&amp;A・報酬関連資料の入口をまとめています。</p>'
        '<nav class="home-actions" aria-label="制度DB一覧"><ul>' + "".join(db_index_items) + '</ul></nav></article>'
    )
    db_index_path = out / "databases" / "index.html"
    db_index_path.write_text(
        handbook.pilot.html_page("制度DBの入口", db_index_body, "../styles.css"),
        encoding="utf-8",
    )
    if any(pattern.search(db_index_path.read_bytes()) for pattern in SECRET_PATTERNS):
        raise RuntimeError("Secret-like material in database index page")
    scanned.append(db_index_path)

    guide_hub_html = (
        '<nav class="home-actions home-guide-hub" aria-label="テーマ別横断ガイド"><h2 class="home-section-heading">テーマ別の横断解説ガイド（6本）</h2>'
        '<p class="home-guide-lead">複数サービスに共通する主要加算・義務化テーマを、告示・公式PDF・国Q&amp;Aとあわせて整理しています。</p><ul>'
        '<li><a class="home-guide-card" href="./guide/shogu-kaizen/index.html"><span class="home-guide-tag">加算・処遇</span><strong class="home-guide-title">介護職員等処遇改善加算</strong><span class="home-guide-desc">区分・要件・届出・公式PDF・Q&amp;A</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/safety-compliance/index.html"><span class="home-guide-tag">義務化・減算</span><strong class="home-guide-title">BCP・虐待防止・身体拘束・感染症</strong><span class="home-guide-desc">義務化項目・減算要件・公式マニュアルPDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/life-productivity/index.html"><span class="home-guide-tag">LIFE・DX</span><strong class="home-guide-title">LIFE関連加算（ADL維持等加算等）・生産性向上</strong><span class="home-guide-desc">BI評価・提出頻度・国保中央会移管・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/dementia-oral-nutrition/index.html"><span class="home-guide-tag">認知症・口腔栄養</span><strong class="home-guide-title">認知症関連加算・研修／口腔・栄養</strong><span class="home-guide-desc">基礎研修・チームケア・一体的取組・公式PDF</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/end-of-life-medical/index.html"><span class="home-guide-tag">看取り・医療連携</span><strong class="home-guide-title">看取り介護・ターミナルケア・協力医療機関</strong><span class="home-guide-desc">令和6年義務化・連携会議見直し・配置医師対応</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '<li><a class="home-guide-card" href="./guide/care-management/index.html"><span class="home-guide-tag">ケアマネ</span><strong class="home-guide-title">居宅介護支援・ケアマネジメント</strong><span class="home-guide-desc">特定事業所加算・入退院連携・モニタリング</span><span class="home-guide-arrow" aria-hidden="true">解説を見る →</span></a></li>'
        '</ul></nav>'
        if with_information else ""
    )
    footer_links_html = (
        '<nav class="home-footer-links" aria-label="関連資料・ガイド"><h2 class="home-section-heading">関連資料・ガイド</h2><ul>'
        '<li><a href="./compare/index.html">横断比較・制度改正ハブ</a></li>'
        '<li><a href="./frontline/index.html">日々の介護業務ハブ</a></li>'
        '<li><a href="./databases/index.html">制度DBの入口</a></li>'
        '<li><a href="./overview/index.html">制度の全体像</a></li>'
        '<li><a href="./guide/index.html">使い方ガイド</a></li>'
        '<li><a href="./sources/index.html">公式資料と出典</a></li>'
        '<li><a href="./handbook-sources/index.html">手引の出典</a></li>'
        '<li><a href="./fees/index.html">通所介護の報酬DB</a></li>'
        '<li><a href="./fees/guidance/index.html">通所介護の報酬案内</a></li>'
        '</ul></nav>'
        if with_information else ""
    )
    search_links = (
        guide_hub_html
        + '<nav class="home-actions" aria-labelledby="home-resources"><h2 id="home-resources" class="home-section-heading">公式資料から直接探す</h2><ul>'
        '<li><a href="./databases/search/index.html">制度DB横断検索</a><p>介護保険法・基準省令・通知・一単位単価・国Q&amp;Aをまとめて検索する</p></li>'
        '<li><a href="./databases/search/qa.html">国Q&amp;A検索</a><p>厚生労働省の介護保険最新情報・Q&amp;Aをサービスやキーワードで調べる</p></li>'
        + ('<li><a href="./legislation/index.html">条文順リーダー</a><p>介護保険法・基準省令・通知・報酬基準を条文順に閲覧する</p></li>' if has_legislation else '')
        + ('<li><a href="./sources/index.html">出典と検証方針</a><p>収載している国の公式資料台帳と確認範囲を確認する</p></li>' if with_information else '')
        + ('<li><a href="./start/index.html">はじめての方へ</a><p>資料の見方と実務での確認手順</p></li>' if with_information else '')
        + '</ul></nav>'
    )
    if '<!-- home-search -->' in text:
        text = text.replace('<!-- home-search -->', _build_home_search_form(), 1)
    if '<!-- work-purpose-hub -->' in text:
        text = text.replace('<!-- work-purpose-hub -->', _build_work_purpose_hub(out, with_information), 1)
    if text.count('<!-- search-links -->') == 1:
        text = text.replace('<!-- search-links -->', search_links)
    else:
        text = text.replace('</article>', search_links + '</article>')
    root_page.write_text(text.replace('</article>', footer_links_html + '</article>'), encoding="utf-8")
    search_page = target / "index.html"
    text = search_page.read_text(encoding="utf-8")
    if "qa-details" in detail_dirs:
        if text.count("<head>") != 1:
            raise RuntimeError("Cannot mark local Q&A availability in integrated search")
        text = text.replace("<head>", '<head><meta name="kaigo-qa-local-details" content="true">')
    if text.count("<h1>") != 1:
        raise RuntimeError("Unexpected search index structure")
    search_page.write_text(text.replace("<h1>", '<p><a href="../../index.html">サービス別手引へ</a> / <a href="./qa.html">国Q&Aを探す</a></p><h1>'), encoding="utf-8")
    navigation_report = navigation.localize(out)
    all_paths = list(out.rglob("*"))
    if any(p.is_symlink() for p in all_paths):
        raise RuntimeError("Symbolic link in integrated output")
    files = [p for p in all_paths if p.is_file()]
    by_suffix = {}
    hashes = {}
    duplicate_files = 0
    duplicate_bytes = 0
    for file in files:
        suffix = file.suffix.lower() or "(none)"
        by_suffix.setdefault(suffix, {"files": 0, "bytes": 0})
        by_suffix[suffix]["files"] += 1
        by_suffix[suffix]["bytes"] += file.stat().st_size
        digest = hashlib.sha256(file.read_bytes()).hexdigest()
        if digest in hashes:
            duplicate_files += 1
            duplicate_bytes += file.stat().st_size
        else:
            hashes[digest] = file
    largest = sorted(
        ({"path": str(file.relative_to(out)), "bytes": file.stat().st_size} for file in files),
        key=lambda item: item["bytes"], reverse=True,
    )[:10]
    return {"directory": str(out), "files": len(files), "bytes": sum(p.stat().st_size for p in files),
            "navigation": navigation_report, "information_pages": information_report,
            "fee_detail_pages": fee_report,
            "by_suffix": by_suffix, "largest": largest,
            "identical_duplicate_files": duplicate_files, "identical_duplicate_bytes": duplicate_bytes,
            "secret_scan_files": len(scanned), "search_services": len(service_files)}


def build() -> dict:
    handbook_result = handbook.build()
    search_dir = None
    try:
        run = subprocess.run(
            ["node", "--import", "./experiments/github-pages-db/register.mjs",
             "experiments/github-pages-db/build.mjs"],
            cwd=ROOT, check=True, capture_output=True, text=True, timeout=180,
        )
        search_dir = Path(json.loads(run.stdout)["dir"])
        result = integrate(Path(handbook_result["directory"]), search_dir, with_information=True)
        result.update({"handbook_services": handbook_result["services"],
                       "handbook_chapters": handbook_result["chapters"]})
        return result
    except BaseException:
        shutil.rmtree(handbook_result["directory"], ignore_errors=True)
        raise
    finally:
        if search_dir:
            shutil.rmtree(search_dir, ignore_errors=True)


def build_with_details() -> dict:
    """Build a larger *private* partial site from the existing Next.js app."""
    handbook_result = handbook.build()
    search_dir = None
    child = None
    try:
        run = subprocess.run(
            ["node", "--import", "./experiments/github-pages-db/register.mjs",
             "experiments/github-pages-db/build.mjs"],
            cwd=ROOT, check=True, capture_output=True, text=True, timeout=180,
        )
        search_dir = Path(json.loads(run.stdout)["dir"])
        corpus = json.loads((ROOT / "data/qa-corpus.json").read_text(encoding="utf-8"))
        supp_path = ROOT / "data/qa-corpus-supplemental.json"
        if supp_path.exists():
            corpus = corpus + json.loads(supp_path.read_text(encoding="utf-8"))
        direct = json.loads((ROOT / "data/qa-direct-evidence.json").read_text(encoding="utf-8"))
        # QA's original related-handbook links must point to the actual
        # generated service index rather than accidentally resolving to the
        # database search index in the combined static directory.
        service_anchors = {}
        for page in (Path(handbook_result["directory"]) / "services").glob("*/index.html"):
            service_id = page.parent.name
            if not re.fullmatch(r"[a-z0-9-]+", service_id):
                raise RuntimeError("Unsafe generated handbook service ID")
            anchors = set(re.findall(r'\bid="([A-Za-z0-9_-]+)"', page.read_text(encoding="utf-8")))
            if not anchors:
                raise RuntimeError("Missing generated handbook navigation anchors")
            service_anchors[service_id] = anchors
        if len(service_anchors) != handbook_result["services"]:
            raise RuntimeError("Incomplete generated service index navigation")
        child, base = qa_details.start_next(pilot_optimized=True)
        qa_result = qa_details.add_details(
            search_dir, base, corpus, direct, max_seconds=480,
            local_service_anchors=service_anchors,
        )
        # Serve legal routes from a fresh validated Next.js process. The shared
        # process had already rendered 7,392 Q&A variants before legal extraction
        # slowed down and hit its 360-second budget (run 41198085626).
        if child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        child = None
        child, base = qa_details.start_next(pilot_optimized=True)
        print("Private legal extraction: fresh local Next.js process started", flush=True)
        legal_result = legal_details.add_details(search_dir, base, max_seconds=360)
        if child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        child = None
        legal_browser_result = legislation.build(Path(handbook_result["directory"]))
        result = integrate(Path(handbook_result["directory"]), search_dir, with_information=True)
        result.update({"handbook_services": handbook_result["services"],
                       "handbook_chapters": handbook_result["chapters"],
                       "qa_details": qa_result, "legal_details": legal_result,
                       "legislation_records": legal_browser_result})
        return result
    except BaseException:
        shutil.rmtree(handbook_result["directory"], ignore_errors=True)
        raise
    finally:
        if child and child.poll() is None:
            child.terminate()
            try:
                child.wait(timeout=5)
            except subprocess.TimeoutExpired:
                child.kill()
                child.wait(timeout=5)
        if search_dir:
            shutil.rmtree(search_dir, ignore_errors=True)


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--with-details"]):
        raise SystemExit("Use --with-details for the larger unpublished experiment")
    result = build_with_details() if sys.argv[1:] else build()
    print(json.dumps(result, ensure_ascii=False))
