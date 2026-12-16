# Phase 3: 信頼性・UX完成 統合レポート（介護のきまり事典）

- **対象リポジトリ**: `Josh-Temple/kaigo-rules`
- **基準コミット（Before）**: `f0a3acbbcd466b467a88489e8bbd31e70acf5ce1`（Phase 1 PR #697 / Phase 2 PR #698 反映済み `main`）
- **作業ブランチ**: `feat/phase3-reliability-ux`
- **公開境界・安全条件**: `noindex,nofollow,noarchive` および `robots.txt: Disallow: /` を全ページで維持。隔離対象（522件の `mesh-*` 要件・182件の未公開ロール）の露出ゼロを継続検証済み。
- **関連ドキュメント**:
  - 実ユーザー検証計画・実施シート: [`docs/phase3/user-testing-plan.md`](./user-testing-plan.md)
  - 独立受入レビュー手順書・証跡チェックリスト: [`docs/phase3/acceptance-runbook.md`](./acceptance-runbook.md)

---

## 1. 公開中サイト実機レビュー & 2. 再現記録（Before 実測）

2026-12-16 に公開中の `https://josh-temple.github.io/kaigo-rules/` を Headless Chrome (CDP) により 6 ビューポート（`360 / 390 / 430 / 768 / 1024 / 1440px`）および 4 印刷モード（`summary / checklist / detail / full`）で実測し、あわせてコード・データ層を監査した。

| 課題領域 | Before の実測・再現結果 | 影響 |
| --- | --- | --- |
| **A. 比較データのハードコード** | `scripts/build_github_pages_integrated_pilot.py` に `VERIFIED_COMPARE_PROFILES`（170セル）と `VERIFIED_READER_ROLE_SUMMARIES` を手書き保持。`verified` 157セルのうち **46セル**に「未確認」「原典確認」の文言が混在し、`dayservice.fees` は `verified` 固定だった。一方 `verification-registry.json` の `human_verified_layers` は **0**。 | 未確認・機械照合のみの項目を「確認済み」と誤認させるリスク、正本更新との乖離。 |
| **B. 改正イベントの現行性誤分類** | `_classify_revision_status()` に `if eff_from and eff_from < "2024-04-01": return "past", "過去規定"` が直書きされ、26件中 **17件が `past`（うち16件は施行日が2024-04-01以前という理由だけの誤分類）**。`upcoming` は 0 件。 | 令和3年・平成30年・平成27年施行の現行継続規定が「過去規定」と誤表示され、閲覧日経過や現行性未確認も検出不可。 |
| **C. 検索品質評価の欠陥** | `scripts/eval_search.mjs` の `recall_at_10` は実質 Hit Rate@10 であり、広すぎる正規表現、開発用と評価用の非分離、ナビゲーション（章）と個別回答（Q&A/条文）の非区別により精度が過大評価（100%表示）されていた。 | 実運用での検索品質改善・劣化を正しく検知できない。 |
| **D. Q&A 重複排除の危険性** | `dedupeDatabaseSearchResults`（`lib/database-search.ts`）および `experiments/github-pages-qa/search-core.mjs` がタイトル先頭50文字で無条件に1件へ潰していた。3,714件中 **1,402件がサイレント欠落**（別質問84件/71グループ、別回答86グループ、別発出日72グループが喪失）。 | 後続改正Q&A・サービス別回答・別論点が検索結果から消失。 |
| **E. 情報設計（IA）の過密化** | `/compare/index.html` に横並び比較・39サービス索引・横断ガイド・制度改正一覧が混在し、改正一覧への独立導線がない。 | 目的別到達性の低下、比較ページ肥大化。 |
| **F. モバイル閲覧・ヘッダ肥大** | 公開サイトの検索ページ `390x844` でヘッダ高 `143px`・`h1Top=254px`。詳細ページでモバイルTOCが重複表示。 | モバイル初見で本文・検索結果が押し下げられる。 |
| **G. 印刷・PDF の日付混同** | 印刷ヘッダで「一次資料の最終確認日」と「印刷日時」「制度の適用期間」「事業所の自己点検日」が十分に分離されず、チェックリストが公式監査記録と誤認される懸念。 | 監査控えとして印刷した際に確認日と印刷日が混同されるリスク。 |
| **Design / Favicon** | 全ページで `favicon` 指定が欠落し、実ブラウザで `GET /favicon.ico -> 404`（コンソールエラー1件）が毎回発生。 | ブラウザエラー発生・タブ識別性低下。 |

---

## 3. 課題A: 比較データの正本統合設計と実装

- **変更ファイル**:
  - 新設: `data/compare/dimensions.json`, `data/compare/requirement-summaries.json`, `data/compare/service-comparison.generated.json`
  - 新設: `scripts/build_compare_matrix.py`, `scripts/validate_compare_matrix.py`, `tests/test_compare_matrix_integrity.py`
  - 更新: `scripts/build_github_pages_integrated_pilot.py`, `scripts/check_github_pages_release_gate.py`
- **設計要点**:
  1. `VERIFIED_COMPARE_PROFILES` / `VERIFIED_READER_ROLE_SUMMARIES` / ハードコード `_build_fees_cell` を完全撤去。
  2. 全17サービス×11項目（187セル）＋39サービス索引を、正本データ・検証レジストリ・`requirement-summaries.json` から自動生成し、各セルに `requirement_id`, `service_id`, `dimension`, `applicability_conditions`, `exceptions`, `legal_basis`, `evidence_node_ids`, `effective_from/to`, 6区分 `verification_state`, `last_verified_at`, `source_text_sha256` を付与。
  3. **6区分の確認状態**を厳格に分離し、UIでは凡例＋各セルの展開詳細（`<details class="cmp-cell-details">`）で根拠条文・確認日を閲覧可能にした。
  4. `validate_compare_matrix.py` をリリースゲートに組み込み、正本とのハッシュ不一致（陳腐化）、隔離データ（522 `mesh-*`）の混入、未確認文言を含むセルの過大昇格を **fail-closed** で阻止。

| 確認状態（6区分） | Before（旧4区分・ハードコード） | After（正本生成・187セル） |
| --- | ---: | ---: |
| `HUMAN_VERIFIED`（人手確認済み） | （`verified` に混在） | **0** |
| `CURRENTNESS_VERIFIED`（現行性確認済み） | （`verified` 157 + `dayservice.fees` 1） | **139** |
| `MACHINE_VERIFIED`（機械照合済み） | （未分離） | **1**（`dayservice.fees`） |
| `UNVERIFIED`（未確認） | 3 | **21** |
| `NOT_COMPARABLE`（比較不能・該当なし） | 10（該当なし8・対象外2） | **10** |
| `NOT_INGESTED`（未収載） | （未分離） | **16** |

- **テスト結果**: `tests/test_compare_matrix_integrity.py` **7/7 PASS**、`validate_compare_matrix.py` **PASS**。

---

## 4. 課題B: 改正・現行性判定仕様とテスト結果

- **変更ファイル**:
  - 新設: `data/revision-currentness-metadata.json`, `scripts/revision_currentness.py`, `tests/test_revision_currentness.py`
  - 更新: `scripts/build_github_pages_integrated_pilot.py`（独立ページ `revisions/index.html` 生成＋クライアントJS自動再評価）
- **設計要点**:
  1. `eff_from < "2024-04-01"` による誤分類ロジックを完全撤去。
  2. **施行時期**（`enacted_past` / `scheduled_future` / `timing_unknown`）と**規定の現行性**（`current_verified` / `current_unverified` / `transition_active` / `transition_expired` / `superseded` / `repealed` / `scheduled` / `non_normative_note`）を2軸分離。
  3. **Fail-Closed 原則**: 日付計算のみで `current_verified`（現行有効・確認済）へ自動昇格させない。検証台帳上の明示的確認がない施行済規定は `current_unverified` とする。
  4. クライアント側JSで閲覧日の日本時間（JST）を基準に自動再評価し、データ確認日（`2026-09-23〜2026-10-05`）からの経過日数に応じて警告バナーを表示。Python実装とJS実装の100%パリティを自動テストで保証。

| 規定の現行性区分（26件・基準日 2026-12-16） | Before | After |
| --- | ---: | ---: |
| `current` / `current_verified`（現行有効・確認済） | 9（根拠なく昇格） | **0** |
| `current_unverified`（現行性未確認） | 0 | **22** |
| `transition_expired`（経過措置終了） | （`past` 17件に混在） | **1**（`fee-guidance.r6.dayservice.bcp-transition`） |
| `superseded`（後続改正により置換済） | （`past` 17件に混在） | **1**（`rouki25.h30.dayservice.plan-record-reference`） |
| `non_normative_note`（範囲・変更なし確認記録） | （`current` に混在） | **2** |
| `past` 誤分類（2024-04-01以前のみを理由） | **16** | **0** |

- **テスト結果**: `tests/test_revision_currentness.py` **11/11 PASS**（必須9受入テストケース＋実データ26件の Python/Node.js 完全一致）。

---

## 5. 課題C: 検索品質評価の再設計・独立クエリ・Before/After比較

- **変更ファイル**:
  - 維持（回帰用）: `tests/search-eval-dataset.json`（既存60クエリは無改変で保持）
  - 新設: `tests/search-eval-independent-v3.json`（独立評価100クエリ: 対象内90 / 対象外10 / 網羅判定54）、`tests/search-eval-holdout-v3.json`（ブラインド25クエリ: 対象内22 / 対象外3 / 網羅判定15）
  - 新設: `scripts/eval_search_v3.mjs`, `tests/test_search_eval_v3.mjs`
- **評価設計の刷新**:
  - すべての期待IDを実在するデータセットIDに100%照合し、0〜3段階の関連度（Graded Relevance）を付与。
  - 旧 `recall_at_10` の誤用を是正し、**Hit Rate@10** と **Recall@10（網羅判定セットのみ）** を厳密分離。
  - **P@5, MRR@10, Hit Rate@10, Recall@10, nDCG@10, Navigation Hit@5, Answer Hit@5, OOS False Positive** を `guide_plus_db`（実運用の横断検索）と `db_only`（DB単体）の2条件で計測。

| 評価セット / 条件 | P@5 | MRR@10 | Hit Rate@10 | Recall@10 (網羅セット) | nDCG@10 | Nav Hit@5 | Ans Hit@5 | OOS FP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **独立100q (`guide_plus_db`)** | 22.7% | 0.7106 | 75.6% | 51.4% (n=54) | 0.5477 | 75.6% | 75.6% | 0.0% |
| **独立100q (`db_only`)** | 18.9% | 0.5967 | 65.6% | 46.7% (n=54) | 0.4625 | 60.0% | 62.2% | 0.0% |
| **Holdout 25q (`guide_plus_db`)** | 15.4% | 0.6883 | 77.3% | 52.8% (n=15) | 0.5290 | 72.7% | 72.7% | 0.0% |
| **Holdout 25q (`db_only`)** | 13.6% | 0.5974 | 68.2% | 52.8% (n=15) | 0.4593 | 68.2% | 68.2% | 0.0% |
| **既存60q 回帰 (`guide_plus_db`)** | 65.9% | 0.9907 | 100.0% | N/A (n=0) | — | — | — | 0.0% |

- **解釈**: 既存60qでは Hit Rate@10 100% と過大に見えていたが、独立100q・Holdout 25qでは実運用の真の精度（Hit Rate@10 75.6〜77.3%、MRR@10 0.688〜0.711、P@5 15.4〜22.7%）が可視化された。`guide_plus_db` は `db_only` に対し MRR@10 で +0.09〜+0.11 優位であり、対象外（OOS）誤検出は 0.0%。
- **テスト結果**: `tests/test_search_eval_v3.mjs` **6/6 PASS**。

---

## 6. 課題D: Q&A重複排除の安全性改善

- **変更ファイル**:
  - 更新: `lib/database-search.ts`, `experiments/github-pages-qa/search-core.mjs`, `experiments/github-pages-db/app.mjs`, `experiments/github-pages-qa/app.mjs`
  - 新設: `tests/qa-dedupe-safety.test.mjs`
- **設計要点**:
  - 50文字プレフィックス切り詰めによるサイレント破棄を廃止し、3層グループ化（**Tier A**: 本文・回答完全一致の複数サービス重複を `groupedServices` に統合、**Tier B**: 同一論点の別回答・別改正時期を `relatedRevisions` として展開UIに格納、**Tier C**: 別質問・別論点は独立表示）を導入。

| 指標（国Q&A 全3,714件） | Before（50文字切り詰め） | After（Tier A/B/C グループ化） |
| --- | ---: | ---: |
| トップレベル表示件数 | 2,312 | **2,400** |
| サイレント欠落件数 | **1,402** | **0** |
| 到達可能な固有Q&A ID数 | 2,312 / 3,714 | **3,714 / 3,714（100%）** |
| Tier A 統合（複数サービス同一回答） | 破棄 | **1,070件**（展開アクセス可能） |
| Tier B 格納（関連改正・別回答） | 破棄 | **244件**（展開アクセス可能） |

- **テスト結果**: `tests/qa-dedupe-safety.test.mjs` **10/10 PASS**、`tests/database-global-search.test.mjs` **18/18 PASS**。

---

## 7. 課題E・F・G・デザイン・Favicon・アクセシビリティ改善

- **課題E（情報設計簡素化）**:
  - トップページの業務目的ハブを6領域（人員配置・勤務表／介護報酬・請求／運営基準・運営指導／日々の介護業務／指定・届出／制度改正）へ整理。
  - `/revisions/index.html` を独立ページ化し、`/compare/index.html` 内の既存アンカー（`#service-diff-compare`, `#staffing-compare`, `#ops-guides`, `#revisions`）とURL互換性を維持。
- **課題F（詳細ページ・モバイル体験）**:
  - `app/reader.css`, `experiments/github-pages-db/style.css`, `scripts/build_github_pages_handbook_pilot.py` を更新し、モバイルの重複TOC抑制、検索ページのモバイルヘッダスリム化（`390x844`: `143px -> 98px`, `h1Top`: `254px -> 210px`）、本文コントラスト強化（`#40554a`）、タップ領域改善を実施。
- **課題G（印刷・A4 PDF信頼性）**:
  - 印刷ヘッダに4日付を明確に分離出力（`制度の適用期間` / `一次資料の最終確認日: 2026-10-03` / `印刷日時: YYYY-MM-DD HH:MM` / `事業所の自己点検日: 未記入`）。印刷日時を一次資料確認日の代替としない設計を保証。
  - チェックリストが「自己点検を補助するものであり、法令適合の証明や公式な監査記録として認証されたものではない」旨を画面・印刷双方に明記。
- **Design & Favicon**:
  - 非ピル型・角丸 0–4px・過度な装飾なしの落ち着いた実務UIを維持。
  - 静的SVGファビコン（`favicon.svg`）をルートおよび `databases/search/` に配置し、全HTMLテンプレート（`qa.html` 含む）から相対参照。404エラーを根絶。

---

## 8. 実ブラウザ Before/After 検証（6ビューポート & 2デプロイ環境）

Headless Chrome (CDP) により、公開中サイト（Before）と Phase 3 静的ビルド最終成果物（`finalize_github_pages_site.py` 通過後: 14,933 HTML / `missing_local_links=0` / `root_relative_links=0` / `unsafe_or_invalid_links=0` / `remaining_legacy_links=0`）を、**環境A: GitHub Pages サブパス (`/kaigo-rules/`)** と **環境B: Cloudflare Pages ルート (`/`)** の両環境で検証した。

| ページ / ビューポート | Before（公開サイト） | After（サブパス `/kaigo-rules/`） | After（ルート `/`） |
| --- | --- | --- | --- |
| `home` `360x800` | `ovf=0`, `hdr=84`, `fav=False`, `404 favicon.ico` | `ovf=0`, `hdr=84`, `fav=True`, **HTTP 404 = 0** | `ovf=0`, `hdr=84`, `fav=True`, **HTTP 404 = 0** |
| `search` `390x844` | `ovf=0`, `hdr=143`, `h1Top=254`, `fav=False` | `ovf=0`, **`hdr=98`**, **`h1Top=210`**, `fav=True` | `ovf=0`, **`hdr=98`**, **`h1Top=210`**, `fav=True` |
| `compare` `360〜1440` | `ovf=0`, `fav=False`, 旧4区分ハードコード | `ovf=0`, `fav=True`, 6区分バッジ＋展開根拠22件 | `ovf=0`, `fav=True`, 6区分バッジ＋展開根拠22件 |
| `revisions` `390 / 1440` | （ページ未存在） | `ovf=0`, `fav=True`, JST自動判定＋経過警告＋フィルタ動作 | `ovf=0`, `fav=True`, JST自動判定＋経過警告＋フィルタ動作 |
| `qa` `390 / 1440` | `hdr=143`, `fav=False` | `ovf=0`, `hdr=98`, `fav=True`（`qa.html`修正後対話検証PASS） | `ovf=0`, `hdr=98`, `fav=True` |
| `dayservice_staffing` `360〜1440` | `ovf=0`, `fav=False` | `ovf=0`, `fav=True`, `robots=noindex,nofollow,noarchive` | `ovf=0`, `fav=True`, `robots=noindex,nofollow,noarchive` |

※ オフラインローカル実行時、外部 `static.cloudflareinsights.com` ビーコンのみ `net::ERR_FAILED` となる（本番配信時には到達可能）。ローカル配信アセットの HTTP 404・JS実行時エラーはすべて **0件**。

---

## 9. A4 PDF 印刷検証結果（3サービス × 4モード = 12 PDF）

Headless Chrome `Page.printToPDF`（A4: `8.27×11.69in`, 余白 `0.4in`）で出力し、`pypdf` によりテキスト抽出検証を実施。

| 対象ページ | `summary`（要点版） | `checklist`（チェックリスト版） | `detail`（詳細版） | `full`（全展開版） | 4日付分離 / 非公式監査明記 |
| --- | --- | --- | --- | --- | --- |
| `handbook/dayservice/staffing.html` | 11p (904 KB) | 1p (409 KB) | 23p (1,636 KB) | 25p (1,691 KB) | **全4モード確認済** |
| `handbook/homevisit/staffing.html` | 9p (839 KB) | 4p (630 KB) | 16p (1,200 KB) | 25p (1,472 KB) | **全4モード確認済** |
| `handbook/elderly-welfare-facility/staffing.html` | 5p (696 KB) | 4p (611 KB) | 8p (1,054 KB) | 15p (1,335 KB) | **全4モード確認済** |

---

## 10. アクセシビリティ（WCAG 2.2 AA）検証サマリ

自動検証で判定できる範囲と、人手検証が必要な範囲を厳密に区別して記録する（自動チェックのみで「WCAG 2.2 AA 完全準拠」とは主張しない）。

| 確認項目 | 検証区分 | 結果 | 備考・残課題 |
| --- | --- | --- | --- |
| 1.4.10 Reflow（360px〜1440px 横溢れ） | 自動（実ブラウザ6幅） | **PASS**（全ページ `overflowPx = 0`） | 比較表は横スクロールコンテナ内で収容 |
| 1.4.1 色の使用（確認状態・現行性バッジ） | 自動＋目視DOM確認 | **PASS** | 全バッジに日本語テキスト＋枠線区別あり |
| 2.4.1 ブロックスキップ（Skip Link） | 自動DOM確認 | **PASS** | 全ページに `本文へスキップ` (`#main-content`) あり |
| 4.1.2 / 4.1.3 状態通知 (`role="status"`, `aria-pressed`) | 自動DOM＋操作確認 | **PASS** | 比較・改正フィルタ・検索状態に適用 |
| 2.5.8 ターゲットサイズ（最小 24×24px） | 自動（BoundingBox計測） | **一部残課題あり** | インライン本文リンク（基準条文リンク等）が `24px` 未満として計測（`home`: 16〜23箇所、`dayservice_staffing`: 30〜40箇所）。WCAG 2.5.8 インライン例外対象を含むが、個別目視確認が必要 |
| 2.1.1 / 2.4.7 キーボード操作・フォーカス可視性 | **人手検証必須** | 未実施（受入レビュー対象） | スクリーンリーダー（NVDA / VoiceOver）実機確認を含む |
| 1.4.3 コントラスト比（全状態・ホバー・印刷） | 一部自動＋**人手確認必須** | 主要補助文字を `#40554a` へ強化済 | 全コンポーネント網羅確認は受入レビュー対象 |

---

## 11. 残存課題・制約・次フェーズへの申し送り

1. **人手検証（Human Verification）は 0 件のまま**: 比較マトリクスの `HUMAN_VERIFIED` および改正イベントの `current_verified` は、法令専門家・担当者による原典精査が完了するまで **0件** を維持する（Phase 3では意図的に自動昇格を禁止した）。
2. **実ユーザー検証・独立受入レビューは未実施**: 本PRでは再現可能な検証計画・シート（[`user-testing-plan.md`](./user-testing-plan.md)）と独立受入レビュー手順書（[`acceptance-runbook.md`](./acceptance-runbook.md)）を整備した。**実ユーザー検証および独立受入レビュー完了まで `main` へのマージ・`noindex` 解除は行わない**。
3. **制度改正一覧の収載範囲**: 現在 `/revisions/index.html` の収載対象は通所介護（26件）のみ。他サービス（訪問介護・特養・老健等）の改正イベントデータ整備は次フェーズ課題。
4. **検索精度のさらなる向上余地**: 独立100qでの P@5 は `22.7%`（Hit Rate@10 `75.6%`）。上位5件のランキング精度改善（同義語辞書・章見出しブースト調整）は Phase 4 以降で Holdout 25q を保護しつつ継続改善可能。
5. **非公開ビルド時の Cloudflare Web Analytics ビーコン**: 静的サイト最終化スクリプトが挿入する外部ビーコンはオフライン環境で `net::ERR_FAILED` となるが、本番公開環境では正常動作する。
