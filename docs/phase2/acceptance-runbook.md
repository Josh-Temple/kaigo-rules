# Phase 2 独立受入レビュー手順書（Step 6: Independent Acceptance Runbook）

- **作成日**: 2026-12-15
- **対象ブランチ**: `feat/phase2-search-compare-ux-a11y`
- **関連ドキュメント**: [`docs/phase2/README.md`](./README.md)

本手順書は、実装担当セッションとは**独立した第三者セッションまたはレビュアー**が、開発者の自己申告（PASS報告・要約）に一切依存せず、リポジトリの成果物と実ブラウザ動作から Phase 2 の受入可否（Go / No-Go）を再現可能に判定するための実行マニュアルである。

---

## 1. 独立性原則と評価境界

### 1.1 独立レビューの鉄則
- **開発者主張を根拠にしない**: PR説明・コミットメッセージ・先行サマリーの「修正済み」「テスト通過」をそのまま引用せず、以下のコマンドとブラウザ操作を自ら実行して一次証跡（ログ・スクリーンショット・PDF・JSON）を取得する。
- **固定SHAで検証する**: 検証開始時の `git rev-parse HEAD`（40桁SHA）を記録し、途中で差分が生じた場合は全ゲートを再実行する。

### 1.2 シミュレーション評価と実ユーザーテストの厳格な区別

| 区分 | 本ランブックで実施できる範囲（開発環境シミュレーション評価） | 本ランブックでは**代替できない**範囲（実ユーザーテスト） |
|---|---|---|
| **実施主体** | 独立レビュアー（人間または別AIセッション）＋ Headless Chromium / Playwright / 自動監査スクリプト | 実際の介護事業所スタッフ（法人請求事務・施設長/管理者・現場介護/看護職・ケアマネジャー） |
| **検証できること** | 12タスクの到達可能性、検索ヒット精度・重複排除、画面崩れ・オーバーフロー、WCAG 2.2 AA 機械/手動確認、A4印刷出力、公開境界隔離、静的配信ポータビリティ | 現場の文脈でのメンタルモデル適合度、専門語・略語の想起パターン、実業務ストレス下での誤読率、主観的信頼感・継続利用意向 |
| **判定時の注意** | 本ランブック全通過は「**技術的・IA/UI受入ゲート通過（シミュレーション基準）**」であり、「実ユーザー検証済み」と記載してはならない。 | 別途、対象ユーザー仮説（`docs/phase2/README.md` 第2章）に基づく被験者テストを計画・実施する。 |

---

## 2. 環境構築・再現ビルド・自動ゲート検証コマンド

リポジトリルート（`kaigo-rules/`）で以下を順番に実行し、すべての終了コードが `0` であることを確認する。

### 2.1 リビジョン確認とユニット・回帰テスト
```bash
# 1. 検証対象SHAの固定記録
git rev-parse HEAD
git status --short

# 2. 公開境界・ナビ・静的安全性テスト
python3 -m unittest \
  tests/test_handbook_publication_boundary.py \
  tests/test_formal_site_display.py \
  tests/test_github_pages_beta.py \
  tests/test_github_pages_legislation_pilot.py \
  tests/test_github_pages_migration_readiness.py -v

# 3. 検索・ハンドブック・データ整合テスト
npm run test:unit
npm run test:database-search
npm run test:handbook
```

### 2.2 静的サイト完全ビルドと公開境界 Fail-Closed 監査
```bash
# 1. 隔離境界の適用確認と Next.js ビルド
python3 scripts/prepare_handbook_publication_boundary.py apply .
npm ci
npm run build

# 2. 静的サイト一括生成（ハンドブック・Q&A・法令詳細・検索シャード・比較ハブ）
mkdir -p /tmp/kaigo-phase2-review
KAIGO_RUN_STATIC_DETAILS=1 python3 scripts/build_github_pages_integrated_pilot.py --with-details \
  > /tmp/kaigo-phase2-review/pages-site-build.log

# 3. 出力ディレクトリパスの取得と最終確定・公開境界監査
SOURCE_SHA="$(git rev-parse HEAD)"
python3 scripts/finalize_github_pages_site.py \
  --build-log /tmp/kaigo-phase2-review/pages-site-build.log \
  --source-sha "$SOURCE_SHA" \
  --github-output /tmp/kaigo-phase2-review/github_output.txt

SITE_DIR="$(awk -F= '$1=="path"{print $2}' /tmp/kaigo-phase2-review/github_output.txt)"
echo "SITE_DIR=$SITE_DIR"

# 4. 独立した公開境界再監査（522隔離要件が .html/.json/.js/.mjs/.css/.gz に0件であること）
python3 scripts/prepare_handbook_publication_boundary.py audit . "$SITE_DIR"

# 5. 静的移行レディネス監査（リンク切れ・ルート相対パス・本番フォールバック・容量予算）
python3 scripts/audit_github_pages_migration_readiness.py "$SITE_DIR" \
  > /tmp/kaigo-phase2-review/migration_audit.json
cat /tmp/kaigo-phase2-review/migration_audit.json
```

### 2.3 ローカル静的配信の起動（ルート配信 & サブパス配信の両立確認）
GitHub Pages（`/kaigo-rules/` サブパス）と Cloudflare Pages（`/` ルート）の両方で動作することを確認するため、ローカルHTTPサーバを起動する。

```bash
# ルート配信（Cloudflare Pages 相当）: http://127.0.0.1:4173/
python3 -m http.server 4173 --bind 127.0.0.1 --directory "$SITE_DIR" &
SERVER_ROOT_PID=$!

# サブパス配信（GitHub Pages /kaigo-rules/ 相当）: http://127.0.0.1:4174/kaigo-rules/
mkdir -p /tmp/kaigo-subpath-serve
ln -sfn "$SITE_DIR" /tmp/kaigo-subpath-serve/kaigo-rules
python3 -m http.server 4174 --bind 127.0.0.1 --directory /tmp/kaigo-subpath-serve &
SERVER_SUB_PID=$!

# 既存ブラウザスモークテスト（存在・動作する場合）
node experiments/github-pages-db/chrome-smoke.mjs || true
```
*(検証終了後は `kill $SERVER_ROOT_PID $SERVER_SUB_PID` で停止する。)*

---

## 3. 12の必須受入タスク（PC 1440px / Mobile 390px / キーボード / A4印刷）

各タスクを **PC（`1440×900`）** と **Mobile（`390×844`、`locale: ja-JP`）** の双方で実行し、コンソールエラー（`pageerror` / `console.error`）と横スクロール（`document.documentElement.scrollWidth - window.innerWidth === 0`）を同時に計測する。

| ID | 対象ペルソナ仮説 | 開始URL | 実行手順・入力クエリ | 合格基準（独立検証チェックポイント） |
|---|---|---|---|---|
| **T01** | 現場職・管理者 | `/databases/search/` | `デイ 看護師 兼務` を検索 | 0件にならず、通所介護の看護職員配置・兼務要件（ハンドブック章またはガイド）が **Top 5** に表示される。略語 `デイ` → `通所介護`、`看護師` → `看護職員` が機能している。 |
| **T02** | 現場職 | `/databases/search/` | `身体拘束が認められる場合`（スペースなし自然文）を検索 | 0件にならず、身体拘束の例外三要件（切迫性・非代替性・一時性）または `/guide/safety-compliance/`・権利擁護章が **Top 5** に表示される。 |
| **T03** | 請求事務・管理者 | `/databases/search/` | `人員欠如減算` を検索 | 0件にならず、人員基準欠如減算の条件・適用時期・減算率に関する解説／根拠が **Top 5** に表示される。 |
| **T04** | 管理者・相談員 | `/databases/search/` および `/databases/search/qa.html` | `生活相談員 資格` を両画面で検索 | 関係のない福祉用具専門相談員Q&Aの**同一重複コピーがTop 5を占拠しない**。生活相談員の資格要件に関するハンドブック章または関連根拠へ到達できる。 |
| **T05** | 現場職・管理者 | `/databases/search/` | ① `事故報告` ② `記録 保存期間` をそれぞれ検索 | ①「お泊まりデイ」Q&Aの3重重複で埋め尽くされず、標準の事故発生時対応に到達できる。② 運営基準の記録の整備（国基準2年保存＋自治体条例5年注意）に到達できる。 |
| **T06** | 請求事務 | `/databases/search/` | `訪問介護 特定事業所加算` を検索 | 関連Q&Aだけでなく、訪問介護の加算要件全体像（ハンドブック章または加算ページ）が **Top 5** から直接開ける。 |
| **T07** | 現場職 | `/`（トップページ） | 「業務目的から探す」→「日々の介護業務」から、`事故報告`・`身体拘束の例外`・`感染症`・`記録保存期間`・`苦情対応`・`法定研修` の6トピックへ遷移 | 6トピックすべてに **2クリック以内** で到達でき、デッドエンドがない。国Q&Aが薄い領域や自治体差（保存期間2年/5年、事故報告様式）に適切な注意喚起がある。 |
| **T08** | 法人本部・管理者 | `/compare/` | Tier 1ペア（例：`通所介護` vs `地域密着型通所介護`、`通所介護` vs `通所リハビリテーション`、`特養` vs `老健`）を比較 | 単なるリンク羅列ではなく、人員配置・設備・運営等の**実質的な要件比較**が表示される。`（未審査）` 等の内部タグが**0件**。未整備項目（`NOT_ESTABLISHED` 等）を捏造せず明示している。 |
| **T09** | 法人本部・請求事務 | `/compare/#revisions` および `/legislation/` | 制度改正一覧（26件）と法令出典ページを確認し、一次出典リンクを辿る | `mhlw-*`、`notice.dayservice.*`、`fee.*` 等の**開発者内部IDが0件**。公式日本語文書名と有効な一次出典リンクが表示され、対象範囲（通所介護の改正一覧であること）が誤認なく明記されている。 |
| **T10** | 管理者・現場職 | `/` および `/handbook/dayservice/staffing.html` | ① 詳細ページの2層構造（第1層要約・警告／第2層折りたたみ根拠）を確認 ② マイサービスに `訪問介護` を固定→リロード ③ チェックリスト項目をチェック→リロード→リセット | ① 第1層で結論・減算リスクが把握でき、第2層展開で根拠条文・Q&Aが開く（3層以上の過度な入れ子なし）。② `localStorage` に永続化され、固定ボタンの **`aria-pressed="true"` が維持される**。③ チェック状態がリロード後も保持され、リセットで全解除される。 |
| **T11** | 全ユーザー（A11y） | `/`, `/databases/search/`, `/databases/search/qa.html`, `/compare/`, `/handbook/dayservice/staffing.html`, `/handbook/dayservice/operations.html` | **キーボードのみ**（Tab / Shift+Tab / Enter / Space）および **Mobile 390px / 360px** で全主要画面を操作 | ① Tab #1 が `.skip-link`（本文へスキップ）である。② `/databases/search/` で **12 Tab以内** に `#query` へ到達。③ 文字サイズ切替がネイティブ `<button type="button">` でEnter/Space動作。④ 全画面のグローバルナビ等に `aria-current="page"` がある。⑤ `/compare/` 全テーブルに `<th scope="col">` と `<caption>` がある。⑥ 360–1440pxで横オーバーフロー `0px`。⑦ 390pxで非インライン操作要素（チェックボックス・ナビリンク・ボタン）が **`24×24 CSS px` 未満0件**。⑧ スティッキーヘッダー等でフォーカスが隠れない（WCAG 2.4.11）。 |
| **T12** | 管理者・現場職（印刷） | `/handbook/dayservice/staffing.html` および `/handbook/homevisit/staffing.html` | **4種のA4印刷モード**（要点・早見 / チェックリスト / 標準 / 根拠条文・Q&A展開フル印刷）をそれぞれ選択し、Chromium の `@media print` / A4 PDF出力を実行 | ① 4モードすべてで出力内容が意図通り切り替わる（フル印刷では閉じた根拠・Q&Aが展開印字され、早見・チェックリストは簡潔に収まる）。② 1ページ目ヘッダーに**サービス名（通所介護／訪問介護）・章タイトル・最終確認日・正規URL/出典**が印字される。③ ナビ・検索・UIボタンが印字されない。④ 印刷ボタンの文言がサービス間で統一されている。 |

---

## 4. 評価メトリクス記録表

独立レビュアーは 12 タスク実行時に以下の9指標を記録する。

| メトリクス | 測定方法（本ランブックでのシミュレーション基準） | 合格目安 | 備考（実ユーザーテストとの違い） |
|---|---|---|---|
| **1. タスク完了率** | 12タスク中、合格基準を完全に満たした件数 / 12 | **12 / 12（100%）** | シミュレーション上での到達可否。実ユーザー完了率は別途計測。 |
| **2. 到達時間（Time to Reach）** | 開始URL表示から目的の要件・結論視認までの経過秒数 | 検索・探索系 **≤ 60秒**（上限120秒） | 事前知識のあるレビュアー値のため、現場初見ユーザーより短く出る点に留意。 |
| **3. クリック数** | 開始画面から目的情報到達までのクリック/タップ回数 | トップ探索系 **≤ 2クリック**、検索系 **≤ 2操作** | 画面遷移コストの客観指標。 |
| **4. クエリ言い換え回数** | T01–T06で初回クエリから正解に辿り着くまでの再検索回数 | **0回**（初回クエリでTop 5到達） | 0件回避・同義語展開の有効性指標。 |
| **5. 重大例外・減算の視認性** | 減算・義務違反・自治体差（2年/5年等）が第1層または見落とさない位置にあるか | 対象全ページで **明確に視認可能** | 色単独依存がないか（WCAG 1.4.1）も同時確認。 |
| **6. 一次出典到達性** | 結論から省令・告示・通知・国Q&A原文または公式URLへ到達できるか | **100%**（リンク切れ・内部ID露出0件） | 根拠トレーサビリティの担保。 |
| **7. 誤認表示チェック** | `（未審査）`・`mhlw-*`・`notice.*`・未検証データ捏造・隔離テキスト混入の有無 | **0件（厳格）** | 1件でも検出された場合は即 **No-Go**。 |
| **8. パフォーマンス** | 検索初回実行レイテンシ、主要シャード `.json.gz` 転送量、コンソールエラー数 | 検索 **< 100ms**、エラー **0件** | モバイル回線想定の軽量性確認。 |
| **9. 運用・保守上の問題** | `localStorage` 異常、フォーカス喪失、文言不統一、サブパス404等 | 重大な運用支障 **0件** | P2相当の軽微課題は一覧化して記録。 |

---

## 5. 静的ホスティング & Cloudflare Pages ポータビリティチェックリスト

`migration_audit.json` および実測ファイルサイズを用いて以下を検証する。

```bash
# 検索シャード・総容量・最大単一ファイルサイズの確認（Cloudflare Pages単一ファイル上限: 25 MiB）
du -sh "$SITE_DIR"
ls -lh "$SITE_DIR/databases/search/"
find "$SITE_DIR" -type f -printf '%s %p\n' | sort -nr | head -n 10
```

| チェック項目 | 検証方法 | 合格基準 |
|---|---|---|
| **インデックスサイズ & 転送量** | `ls -lh "$SITE_DIR/databases/search/"` | 新規粒状ハンドブックインデックス `.json.gz` が軽量（目安 **≤ 50 KB**）、`core.json.gz` / `qa.json.gz` に異常肥大なし。 |
| **総容量 & 単一ファイル上限** | `migration_audit.json` の `total_bytes` と `find` 最大ファイル | 総容量 `< 1,000,000,000 bytes`（GitHub Pages 1 GB予算内）、単一ファイル `< 25 MiB`（Cloudflare Pages上限内）。 |
| **相対リンク完全性** | `migration_audit.json` の `blockers` ＋ サブパスサーバ（`:4174/kaigo-rules/`）実閲覧 | `root_relative_links == 0`、`missing_local_links == 0`、`production_fallback_links == 0`、`unsafe_or_invalid_links == 0`、`javascript_references_to_production == 0`。 |
| **JS-off 基本可読性** | Chromium で `javaScriptEnabled: false` にして `/`, `/services/dayservice/index.html`, `/handbook/dayservice/staffing.html`, `/compare/`, `/databases/search/` を表示 | ハンドブック本文・一次出典リンク・`<details>` 折りたたみ・比較表・ナビゲーションがJS無効でも読める。検索ページはJS必須である旨が崩れずに分かる。 |
| **隔離データ完全遮断** | `prepare_handbook_publication_boundary.py audit . "$SITE_DIR"` | 終了コード `0`、`quarantined_requirements == 522`、`.gz` 含む全配布ファイルで隔離文字列 **0件**。 |
| **URL 後方互換性** | 主要正規URLへのHTTPステータス確認 | `/`, `/services/<sid>/index.html`, `/handbook/<sid>/staffing.html`, `/handbook/<sid>/operations.html`, `/handbook/<sid>/remuneration.html`, `/handbook/<sid>/additions.html`, `/databases/search/`, `/databases/search/qa.html`, `/compare/`, `/legislation/` がすべて **HTTP 200**。 |
| **必須フッター免責文言** | `finalize_github_pages_site.py` の通過 | 全HTMLページに `REQUIRED_CAUTION` が残存し、改変・欠落なし。 |

---

## 6. Go / No-Go 判定基準と受入証跡フォーマット

### 6.1 判定ルール
- **No-Go（リリース不可・ブロッカー）** — 以下のいずれか1つでも該当する場合：
  1. `prepare_handbook_publication_boundary.py audit` または `finalize_github_pages_site.py` が失敗（隔離データ混入・ページ数不整合・免責文言欠落）。
  2. `migration_audit.json` のリンク／セキュリティ系ブロッカー（`root_relative_links`, `missing_local_links`, `production_fallback_links`, `unsafe_or_invalid_links`, `javascript_references_to_production`）が1件以上。
  3. 12必須タスク（T01–T12）のいずれかで **P0/P1相当の不合格**（検索0件・重複放置、内部ID/`（未審査）`露出、比較データ捏造、A4印刷でのサービス名欠落、WCAG 2.2 AA違反のタッチターゲット/フォーカス隠蔽/ネイティブボタン未対応、JSランタイムエラー）。
- **Conditional Go（条件付き承認）** — 上記ブロッカーが0件で、P2相当の軽微な表示・文言調整のみ残存し、追跡Issue化されている場合。
- **Go（技術的・シミュレーション受入承認）** — 全自動ゲート通過、12必須タスク全合格、ポータビリティ全項目合格、P0/P1残件0件。

### 6.2 独立レビュー記録テンプレート
独立レビュアーは検証結果と固定SHAを以下の形式で記録する（本番リリースゲート `scripts/check_github_pages_release_gate.py` へ接続する際の一次証跡となる）。

```markdown
## Independent Acceptance Sign-Off (Phase 2)
- **Reviewer**: <独立レビュアー名 / セッションID>
- **Review Date**: YYYY-MM-DD
- **Verified Commit SHA**: <40-char git rev-parse HEAD>
- **Evaluation Scope**: Simulated Dev-Environment Black-Box Review (NOT real-user usability testing)
- **Automated Gates**:
  - `prepare_handbook_publication_boundary.py audit`: PASS / FAIL
  - `finalize_github_pages_site.py`: PASS / FAIL
  - `audit_github_pages_migration_readiness.py`: PASS / FAIL (blockers=0)
  - Unit / Search / Handbook Tests: PASS / FAIL
- **12 Mandatory Tasks (PC 1440px / Mobile 390px / Keyboard / 4 A4 Print Modes)**:
  - T01–T12: <X / 12 PASS> (失敗・所見があるタスクIDを列挙)
- **Static Hosting & Cloudflare Pages Portability**: PASS / FAIL
- **Decision**: GO / CONDITIONAL_GO / NO_GO
- **Evidence Paths**: <スクリーンショット・PDF・migration_audit.json 等の保存先>
```
