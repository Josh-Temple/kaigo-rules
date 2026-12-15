# Phase 2 設計・調査・アーキテクチャ統合インデックス（介護のきまり事典）

- **作成日**: 2026-12-15
- **対象ブランチ**: `feat/phase2-search-compare-ux-a11y`
- **関連ドキュメント**:
  - 独立受入レビュー手順書（Step 6）: [`docs/phase2/acceptance-runbook.md`](./acceptance-runbook.md)
  - 既存アーキテクチャ・公開境界契約（重複記述せず参照）: [`docs/multi-service-architecture.md`](../multi-service-architecture.md), [`docs/service-scope-contract.md`](../service-scope-contract.md), [`docs/deployment-formal-site.md`](../deployment-formal-site.md)

本書は、Phase 1 のリファレンスサイト調査・学術文献レビューおよび Phase 2 の現行サイト実測監査（BEFORE）・データ／コードベース監査を統合し、今後の開発者・レビュアーが再利用できる形で設計判断と制約を整理したものである。

---

## 1. 参照サイト・学術知見と本サイトへの設計応用

> **記述原則**: 一次サイト観察・査読文献・W3C勧告から得た事実を **`[原典・実証知見]`**、それを「介護のきまり事典」へ適用した設計判断を **`[本サイトへの設計応用]`** として厳格に区別する。

### 1.1 7つの参照サイト調査（＋補足1サイト）

| 参照サイト | `[原典・実証知見]`（サイト観察から確認された構造・仕様） | `[本サイトへの設計応用]`（介護のきまり事典での解釈・適用） |
|---|---|---|
| **CQC** (Care Quality Commission) | 法令詳細を「①意図 → ②罰則・強制力 → ③適用除外Note → ④法令原文 → ⑤条項別実務ガイダンス」の順で1対1対応させ、冒頭に `Page last updated` と単ページ／一括ダウンロードを併置。検索にスコープ切替を前置。 | 詳細ページの冒頭に「結論・減算/違反リスク・適用除外」を置き、法令原文と実務要件を対応付ける。検索スコープ（横断・国Q&A・サービス）を明示する。 |
| **NICE** | H1直下に `Reference number / Published / Last updated` と水平タブ（Guidance / Tools / Evidence / History）を配置。実行すべき「Recommendations」と根拠・影響「Rationale and impact」を双方向リンクで分離。 | 算定要件・必須義務の結論層と、根拠条文・解釈通知・改定影響の詳細層を分離し、相互移動できるようにする。 |
| **GOV.UK Design System** | `Warning text`（法的罰則・重大不利益）と `Inset text`（補足・引用）を厳格分離。`Tag` はユーザー調査でボタン誤認が判明したため**非クリック・淡色背景＋濃色文字・形容詞ラベル**を採用。5px倍数の垂直リズムと `<dl>` による `Summary list` を標準化。 | 減算・返還・指定取消リスクのみ高視認 Warning とし、補足・運用例は控えめな装飾へ分離。状態ラベルは非クリック・非色依存（テキスト明記）とする。 |
| **eCFR** | 条文番号直接ジャンプと全文検索を統合。冒頭に法的地位（`authoritative but unofficial`）と鮮度（`up to date as of`）を明示。`Timeline` / `Compare Dates`（赤緑／紫橙の色覚配慮差分）、`Details` に正規URL・正式引用表記・Print/PDFを集約。 | ページ上部に適用基準・最終確認日と一次出典リンクを固定配置。印刷・引用コピー時に正式出典とURLを残す。 |
| **CMS MCD** | 全国基準（NCD）・地域基準（LCD）・請求記事（Billing & Coding Article）を分離し相互紐付け。検索最上段にキーワード/ID/コード統合入力と州・管轄地域フィルタを並列配置。ID接頭辞で確定/案を識別。 | 全国一律基準（厚労省省令・告示）と自治体ローカルルール（保存期間2年/5年、事故報告様式等）の境界を明示し、内部IDではなく人間に読める正式名称で提示する。 |
| **USWDS** | 長文冒頭に3〜5点（各20語以内）の `Summary box` を配置し見出しと同語彙でアンカー誘導。`In-page navigation`（スティッキー目次）、最適行長45〜90文字（推奨66文字）、段落間 `1em`、見出し上余白は下余白の1.5倍以上を規定。 | 長文手引ページ冒頭に要点サマリーを置き、本文行長（日本語35〜45文字相当）と見出し余白比率（1.5:1以上）でスキャン性を確保する。 |
| **Diabetes Canada CPG** | 最上位で専門職向けと当事者向けを分離し、Full Guidelines と **Quick Reference Guide（現場早見版）**・付録・配布PDFを多層提供。例外群（高齢者・腎機能低下等）を別枠分離し、全勧告に根拠強度を併記。 | 単一の23ページ一括印刷ではなく、「早見・チェックリスト・標準・根拠展開フル」の4種A4印刷モードを用意し、現場掲示と運営指導の両用途に対応する。 |
| *（補足）Microsoft Learn* | 3カラム構成、横長表の `Expand table`、5段階Alertを定義しつつ「読み飛ばし防止のため乱用禁止」を明文化。 | 横長の比較表・報酬表は局所スクロール＋可読性確保を徹底し、警告ボックスの乱用を避ける。 |

### 1.2 6つの学術研究領域 ＋ WCAG 2.2 AA 規格

| 研究領域・規格 | 主要一次文献・規格 | `[原典・実証知見]` | `[本サイトへの設計応用]` |
|---|---|---|---|
| **1. Information Foraging（情報採餌理論）** | Pirolli & Card (1999) | 探索者はリンク・見出し・スニペットの「情報香（Information Scent）」から遷移先の価値を推定する。情報香が弱いとランダム探索・早期離脱を招く。 | 一覧・検索結果・トップの「日々の介護業務」カードに実務語彙（事故報告、身体拘束の例外、記録保存期間等）と核心条件を併記し、遷移前の予測精度を高める。 |
| **2. Information Architecture（幅と深さ）** | Miller (1981); Snowberry et al. (1983); Larson & Czerwinski (1998) | 深い3階層（`8×8×8`: 平均58秒）より浅く広い2階層（`16×32`: 平均36秒）が高速かつ低エラー。ただしトップに無秩序に32項目を並べると迷子が増えるため、意味的グルーピングが不可欠。 | 「トップ（意味的カテゴリ別ハブ）→ 一覧/検索 → 詳細」の2階層到達を基本とし、39サービスを意味群ごとに整理して探索負荷を抑える。 |
| **3. Faceted Search（ファセット検索）** | Yee et al. (2003); Hearst (2006, 2009) | Flamenco評価実験で90%がファセットUIを好選、97%が全体像把握に有用と回答。動的件数（Query Preview）表示と0件選択肢の抑止によりゼロ件迷子を防ぎ、想起より再認を促す。 | キーワード検索とサービス種別・文書区分等の直交絞り込みを統合し、ヒット件数を動的表示して0件デッドエンドを防ぐ。 |
| **4. Progressive Disclosure（段階的開示）** | Nielsen (2006) | 初回層に高頻度・最重要要素、第2層に詳細・例外を置くことで学習容易性・効率・エラー率を改善。**2層を超える入れ子開示は現在地喪失を招く**ため禁止。 | 詳細ページを「第1層：結論・要件要約・減算警告」「第2層：`<details>` による根拠条文・解釈通知・Q&A」の2層に統一し、3層以上のネストを避ける。 |
| **5. Layered Digital CPGs（多層診療ガイドライン）** | Kristiansen et al. (2015); Brandt et al. (2017) | 現場専門職の疑問解決は2分以内が求められる。RCT（医師181名）で72%が多層形式を好選（標準形式16%）。`1A/2C` 等の英数字コードは専門職でも誤解するため平易表現が優位。 | 内部ID（`mhlw-*`, `notice.dayservice.*`）や抽象略号を主見出しに出さず、平易な日本語の結論・義務水準を最上部に配置する。 |
| **6. Task-Based Usability（専門職情報サイト）** | Nielsen B2B (2006); Leckie et al. (1996); Makri et al. (2008) | B2Bサイトのタスク成功率は58%と低い。調査者・承認者・現場の分業が存在するため、要約と一次根拠の両方を障壁なく提示し、セグメント境界と一次法源検証（Verifying/Chaining）を支援する必要がある。 | 同一ページ内で「要約把握」「根拠条文コピー」「現場向け印刷」を完結させ、定員区分等の適用境界を明記する。 |
| **7. WCAG 2.2 AA** | W3C WCAG 2.2 (2023/2024) | `2.4.11` フォーカス隠蔽禁止、`2.5.8` ターゲットサイズ最低 `24×24 CSS px`、`1.4.1` 色単独依存禁止、`1.4.3` コントラスト `4.5:1`、`1.4.10` 320pxリフロー、`3.2.3/3.2.6` ナビ・ヘルプの一貫配置。 | `scroll-padding-top` 設定、モバイル主要操作 `>= 24px`（推奨 `32–44px`）、ネイティブ `<button>` 化、静的 `aria-current="page"`、`<th scope="col">` を実装基準化する。 |

---

## 2. 対象ユーザー仮説（未検証仮説）

> **重要**: 以下は Phase 1/2 の設計前提として置いた**未検証仮説（Unvalidated Hypotheses）**であり、実ユーザー調査（インタビュー・実務観察・被験者テスト）で検証された事実ではない。実ユーザー評価は別途フェーズで実施する必要がある。

1. **法人本部・請求事務担当（仮説）**: 月次請求や加算届出の前に、PC中心で複数サービスの人員・加算要件・改正適用時期を横断比較し、一次根拠（告示・通知・国Q&A）を確認して社内稟議・自治体照会へ使う。
2. **施設長・管理者（仮説）**: 運営指導（実地指導）準備や欠員発生時に、「人員欠如減算」や法定委員会・研修・記録保存の抜け漏れを短時間（目安2分以内）で確認し、根拠付きA4印刷物をファイル保管・掲示する。
3. **現場職：介護職・看護職・生活相談員・ケアマネジャー（仮説）**: シフト中や申し送り前後にスマートフォン（360–430px幅）から日常語（「デイ」「看護師」「身体拘束が認められる場合」「事故報告」等）で検索・探索し、例外条件や即応手順を確認する。

---

## 3. Phase 2 設計判断（Priorities A–F ＋ WCAG 2.2 AA）

Phase 2 開始前の実測監査（`phase2_before_review.md`）で検出された P0〜P2 課題に対し、以下の優先度 A〜F で改修を設計した。

### Priority A: 横断検索・国Q&A検索の抜本改修（`/databases/search/`, `/databases/search/qa.html`）
- **課題（BEFORE）**: 実務10クエリ中6件が失敗（`デイ 看護師 兼務`、`身体拘束が認められる場合`、`人員欠如減算` が0件；`生活相談員 資格` や `事故報告` で同一Q&Aが3重重複；ハンドブック本文が条文原文の下に埋没）。
- **採用アーキテクチャ**: **BM25F（フィールド重み付け）＋ 文字バイグラム（2-gram）＋ NFKC/表記揺れ正規化 ＋ 拡張同義語・略語辞書**（純JS ~3–5 KB ＋ 公開境界済み粒状インデックス `.json.gz` 約14–22 KB）。
  - *不採用案*: Kuromoji.js / WASM 形態素解析（辞書 ~15–18 MB・モバイル初回起動 1.5–4 秒で静的配信予算を超過）、TinySegmenter（介護法令の未知語分割精度が不足）。
- **必須要件**:
  - 略語・日常語展開（例：`デイ`→`通所介護`、`看護師`→`看護職員`、`人員欠如減算`→`人員基準欠如`、`サ責`→`サービス提供責任者`）。
  - スペースなし自然文クエリ（例：`身体拘束が認められる場合`）のバイグラム／部分一致フォールバック。
  - ハンドブック解説・ガイドページを条文単体より上位に評価するスコアリングと、同一内容Q&Aの重複排除（deduplication）。
  - 新規インデックスファイルを追加する場合、`scripts/build_github_pages_integrated_pilot.py` の `STATIC_FILES` および `expected` 許可リストへ必ず登録する。

### Priority B: 実質的なサービス横断比較（`/compare/`）
- **課題（BEFORE）**: 39サービス比較表が「リンク羅列のみ」で実質比較できず、一部サービス（介護予防訪問看護等）に内部QAタグ `（未審査）` が露出。
- **データソース階層（重要）**: `data/handbook-content.json` の公開 `role_sections` は **4サービスのみ**（`dayservice` 5件, `dayrehab` 7件, `homevisit` 10件, `small-scale-multifunctional` 16件；残り35サービスは0件または全件隔離済み）。したがって比較データは以下の4層から検証済み情報のみを統合する：
  1. `data/handbook-content.json`（公開38要件のみ、`quarantined()` 除外必須）
  2. `scripts/handbook_reader_enhancements.py`（一次根拠紐付け済み17モジュール・15サービス）
  3. 省令・基準データ層（`data/ordinance37-nodes.json`, `data/shared/standards/service-ordinance-map.json` — 全39サービスで `governing_standards_ordinance` が `body=PASS / currentness=PASS_BOUNDED_VERIFIED`）
  4. 全国標準リーダー設定（`lib/handbook/*.ts`）
- **比較ペアのレディネス区分**:
  - **Tier 1（詳細比較可）**: Pair A（`dayservice` vs `community-dayservice`）、Pair B（`dayservice` vs `dayrehab`）、Pair D（`elderly-welfare-facility` vs `elderly-health-facility`）※`fee_calculation_guidance` 等の `NOT_ESTABLISHED` 欄は捏造せず未整備と明記。
  - **Tier 2（選択的／省令構造比較）**: Pair C（`homevisit` vs 訪問系他5サービス）、Pair E（通常 vs `preventive-*` 14サービスのうち検証済みリーダーを持つ5サービス）。隔離対象（`mesh-*`）は絶対に混入させない。

### Priority C: 現場職向け探索導線「日々の介護業務」（`/` ＋ 運営基準各章）
- **課題（BEFORE）**: トップの「日々の介護業務」カードに3リンクしかなく、`事故報告`・`身体拘束の例外`・`感染症`・`記録保存期間`・`苦情対応`・`法定研修` へ直接到達できない。
- **設計判断**: 6つの現場実務カテゴリ（①事故・緊急時対応 ②身体拘束・虐待防止 ③感染症・衛生管理 ④介護記録・計画書 ⑤利用者・家族への対応 ⑥職員の資格・研修）を1〜2クリック以内で到達可能にする。
- **検証済みデータの空白（正直な開示ルール）**:
  - ハラスメント対策（Q&A 0件）、苦情処理（1件）・秘密保持（1件）、食中毒（2件）・インフルエンザ（1件）など国Q&Aが薄い領域は、省令本文や厚労省公式マニュアルへ案内する。
  - 記録保存期間（国基準2年 vs 多くの自治体条例5年）および事故報告様式・提出期限は自治体ローカルルールである旨を必ず併記する。

### Priority D: 制度改正一覧の整理と開発者内部IDの除去（`/compare/#revisions`）
- **課題（BEFORE）**: 26件すべての改正行で `mhlw-r8-fee-amendment87` や `notice.dayservice.operation.bcp` 等の生IDが露出し、対象が `dayservice` のみであることも不明瞭。
- **解決方針**:
  - `source_id`（8/8件）は `data/sources.json` および `data/*-source-chain.json` から正式日本語文書名・厚労省URLへ100%解決する。
  - `target_ids` / `target_node_id`（30/30件）は `data/remuneration-current-skeleton.json` / `fee-guidance-current-skeleton.json` / `notice-current-skeleton.json` から日本語見出しへ100%解決する。
  - 現時点で収録されている26件は「通所介護（dayservice）」対象であることを明示し、JSONに存在しない `issued_date`（厳密日付）や未確認の経過措置を創作しない。

### Priority E: 詳細ページ人間工学と4種のA4印刷モード
- **課題（BEFORE）**: A4印刷でサービス名（`通所介護` 等）・確認日・出典URLが欠落し、23ページ一括出力の1モードのみ。印刷ボタン文言もページ間で不統一。
- **設計判断**:
  - `@media print` ヘッダーに**サービス名・章タイトル・最終確認日・正規URL/一次出典サマリー**を必ず印字し、ナビ・操作ボタンを非表示化。
  - **4種のA4印刷モード**（①要点・早見印刷 ②チェックリスト印刷 ③標準印刷 ④根拠条文・Q&A展開フル印刷）を提供し、閉じている `<details>` の展開制御を `beforeprint`/`afterprint` 等で確実に反映する。
  - 全サービスで印刷ボタン文言を統一する。

### Priority F & WCAG 2.2 AA: 一貫性・操作性・アクセシビリティ負債の解消
- **文字サイズ切替のネイティブ `<button type="button">` 化**: `<span role="button">` を廃止。同時に `experiments/github-pages-db/chrome-smoke.mjs` の `document.querySelector('button')` を `#search button[type="submit"]` 等へ更新し、`#query` 到達までの Tab ステップ数 `< 12` 制約を維持する。
- **静的 `aria-current="page"` 付与**: `print.js` 非読込の検索ページを含め、ビルド時（`scripts/prepare_github_pages_beta.py`）に全ページのアクティブナビへ付与する。
- **タッチターゲット最小サイズ（WCAG 2.5.8）**: モバイル（390px）で24px未満だったチェックボックス（19.2px）や一覧・目次リンク（20–22px）を最低 `24×24 CSS px` 以上（主要操作は `32–44px` 目安）に引き上げる。
- **テーブルアクセシビリティ**: `/compare/` の全テーブルに `<th scope="col">` と `<caption>` を付与する。
- **キーボード・状態整合**: `.skip-link` を最初の Tab ストップにし、マイサービス固定ボタンの `aria-pressed` 状態を維持、フォーカスリングトークンを全画面で統一する。

---

## 4. データ保護・公開境界ルール（変更禁止・Fail-Closed）

Phase 2 以降のあらゆる改修（検索インデックス拡張・比較表追加・UI再設計）は、以下の3つの Fail-Closed ゲートを**一切緩和せず**に通過しなければならない。

1. **ハンドブック隔離ゲート（`scripts/prepare_handbook_publication_boundary.py`）**:
   - `data/handbook-content.json`（SHA-256 `DATA_HASH` 固定）に含まれる **522件の隔離要件**（`id.startswith("mesh-")` または説明文に `Research Mesh` と `隔離候補` を含む要件、計182セクション）をビルド出力から完全排除する。
   - `audit` コマンドは配布物内の全 `.html`, `.json`, `.mjs`, `.js`, `.css`, `.txt`, `.xml`, **`.gz`** を走査し、隔離要件の35文字以上の行が1文字でも含まれていれば即座に失敗（`RuntimeError`）させる。**新規検索インデックス（`.json.gz` 含む）も必ず隔離フィルタ後に生成すること。**
2. **段階的公開許可リスト（`data/bounded-publication-allowlist.json` / `lib/publication-policy.ts`）**:
   - 95セルの `(service_id, source_family)` 許可リスト、6つの安全フィールド、5つの禁止フィールド（`cross_layer_relation_assertion` 等）を遵守し、未検証の関係性や未審査本文を公開データへ混ぜない。
3. **最終確定・文言アサーションゲート（`scripts/finalize_github_pages_site.py`）**:
   - ページ総数（`handbook_services == 39`, `handbook_chapters == 585`, `legal_details == 1552`, `qa_details == 7392 + 2 * supplemental_count`）、`READER_ENHANCEMENTS`（17件）、および全HTMLページのフッター免責文言 `REQUIRED_CAUTION`（`最新の基準・ローカルルール・届出様式は、必ず国の原典および所管の指定権者・保険者（自治体）にご確認ください。`）を厳格検証する。冗長なバナー整理時も `REQUIRED_CAUTION` は削除・改変しない。
