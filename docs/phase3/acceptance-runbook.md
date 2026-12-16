# 独立受入レビュー手順書（介護のきまり事典 Phase 3）

本手順書は、開発セッションとは独立した第三者レビュー担当者が、固定コミットSHA上で Phase 3 の全成果物（課題A〜G、実機ブラウザ検証、A4印刷PDF、アクセシビリティ、公開境界）を同一条件で再現・検証するための手順をまとめたものです。

> **承認方針**: 独立受入レビューを経ずに最終品質承認を宣言しないでください。本番（`main`）へのマージ、公開デプロイ、`noindex` の解除は既存の承認手順に従います。

## 1. 前提環境の準備

```bash
git fetch origin
git checkout <FIXED_COMMIT_SHA>
python3 --version   # 3.11+
node --version      # 22+ (--experimental-strip-types 対応) または 18+
google-chrome --version
```

## 2. 最優先課題A〜D の独立自動検証

### 課題A：比較データの正本統合・陳腐化検知・隔離流入防止
```bash
python3 scripts/build_compare_matrix.py --check
python3 scripts/validate_compare_matrix.py
python3 -m unittest -v tests/test_compare_matrix_integrity.py
```
- 確認観点: `scripts/build_github_pages_integrated_pilot.py` に `VERIFIED_COMPARE_PROFILES` の直書きが残っていないこと、1文字ハッシュ改変で陳腐化エラーが出ること、`mesh-*` 隔離要件混入が拒否されること、`HUMAN_VERIFIED` への不当昇格が拒否されること。

### 課題B：制度改正の現行性判定・9ケース受入試験・Python/JS一致
```bash
python3 -m unittest -v tests/test_revision_currentness.py
```
- 確認観点: `eff_from < "2024-04-01"` 固定カットオフが廃止されていること、必須9ケース（2024年以前施行で現行有効 / 適用終了日 / 廃止 / 後続置換 / 将来適用 / 経過措置中 / 経過措置終了後 / 適用期間不明 / 日付境界4時点）と実データ26件の判定が Python とブラウザJSで完全一致すること。

### 課題C：検索品質評価（独立評価100件 ＋ 保留セット25件 ＋ 回帰60件）
```bash
# 1. 指標計算ロジック・ID実在性・セット非重複の検証
node --experimental-strip-types --test tests/test_search_eval_v3.mjs

# 2. 独立評価セット（100件）の実測
node --experimental-strip-types scripts/eval_search_v3.mjs --dataset tests/search-eval-independent-v3.json

# 3. 独立レビュー用保留セット（25件：開発中の最適化未使用）の実測
node --experimental-strip-types scripts/eval_search_v3.mjs --dataset tests/search-eval-holdout-v3.json

# 4. 既存60件回帰テスト（Hit Rate@10 正確表記）
node --experimental-strip-types scripts/eval_search_v3.mjs --legacy-regression
```

### 課題D：Q&A重複除去の安全性（必須7ケース ＋ 全3,714件消失ゼロ確認）
```bash
node --experimental-strip-types --test tests/qa-dedupe-safety.test.mjs
node --experimental-strip-types --test tests/database-global-search.test.mjs
```

## 3. 静的サイトビルド・公開境界・リリースゲート検証

```bash
# 静的サイト全体ビルド＆ファイナライズ（既存公開境界・noindex・リンク検査含む）
python3 scripts/build_github_pages_integrated_pilot.py --output-dir /tmp/kaigo-phase3-site
python3 scripts/finalize_github_pages_site.py /tmp/kaigo-phase3-site
python3 scripts/prepare_handbook_publication_boundary.py audit /tmp/kaigo-phase3-site
python3 scripts/check_github_pages_release_gate.py
```
- 確認観点: 隔離522件の漏洩 0件、`root_relative_links == 0`、`missing_local_links == 0`、全HTML `noindex` 維持、`robots.txt` `Disallow: /` 維持。

## 4. 実機ブラウザ検証（3環境 × 6画面幅 × A4印刷PDF 4形式）

### 環境1：GitHub Pages 相当のサブパス配信（`/kaigo-rules/`）
```bash
mkdir -p /tmp/gh-pages-root && ln -sfn /tmp/kaigo-phase3-site /tmp/gh-pages-root/kaigo-rules
python3 -m http.server 8765 --directory /tmp/gh-pages-root &
SRV_PID=$!
python3 scripts/phase3_browser_audit.py \
  --base-url http://127.0.0.1:8765/kaigo-rules/ \
  --out-dir /tmp/phase3-audit/subpath \
  --label phase3-subpath \
  --with-pdf
kill $SRV_PID
```

### 環境2：Cloudflare Pages 相当のルート配信（`/`）
```bash
python3 -m http.server 8766 --directory /tmp/kaigo-phase3-site &
SRV_PID=$!
python3 scripts/phase3_browser_audit.py \
  --base-url http://127.0.0.1:8766/ \
  --out-dir /tmp/phase3-audit/root \
  --label phase3-root
kill $SRV_PID
```

### 環境3：公開サイト読み取り検証（改善前ベースライン比較用）
```bash
python3 scripts/phase3_browser_audit.py \
  --base-url https://josh-temple.github.io/kaigo-rules/ \
  --out-dir /tmp/phase3-audit/live \
  --label baseline-live \
  --with-pdf
```

確認項目:
- 6画面幅（`360`, `390`, `430`, `768`, `1024`, `1440` px）で横溢れ `overflowPx == 0`
- `console_errors == 0`, `http_errors == 0`（`/favicon.ico` 404 が解消されていること）
- A4印刷PDF 4形式（`summary`, `checklist`, `detail`, `full`）で「制度の適用期間 / 一次資料の最終確認日 / 印刷日時 / 事業所の自己点検日」が独立表示され、不要UIが印字されないこと

## 5. WCAG 2.2 AA 手動・自動確認チェックリスト

自動検査の通過だけで WCAG 2.2 AA 適合を宣言せず、各基準の検証区分を明記してください。

| 基準 | 確認内容 | 検証区分 | Phase 3 確認結果 / 記録 |
| :--- | :--- | :---: | :--- |
| 1.3.1 情報および関係性 | ネイティブHTML要素（`<button>`, `<nav>`, `<main>`, `<details>`, `<table>`/`<caption>`/`<th>`）と見出し階層 | 自動＋手動 | 実施後記録 |
| 1.4.1 色の使用 | 確認状態・改正ステータスが色単独でなくテキストラベルで区別可能 | 自動＋手動 | 実施後記録 |
| 1.4.3 コントラスト（最低限） | 通常テキスト 4.5:1 以上（`.meta` `#40554a` 等含む） | 自動＋手動 | 実施後記録 |
| 1.4.4 テキストのサイズ変更 | ブラウザ200%拡大およびサイト内文字サイズ切替で情報欠落なし | 手動確認必要 | 実施後記録 |
| 1.4.10 リフロー | 360px幅で2次元スクロール（横溢れ）なし（データ表の意図的横スクロール除く） | 自動（CDP） | 実施後記録 |
| 2.1.1 キーボード | 検索・比較・フィルタ・展開・印刷モード切替をキーボードのみで操作可能 | 手動確認必要 | 実施後記録 |
| 2.4.1 ブロックスキップ | `.skip-link` で `#main-content` へ直接移動可能 | 自動＋手動 | 実施後記録 |
| 2.4.3 フォーカス順序 | Tab順序が視覚的・論理的順序と一致 | 手動確認必要 | 実施後記録 |
| 2.4.7 フォーカスの可視化 | `:focus-visible`（`3px solid #b45309`）が全操作要素で視認可能 | 自動＋手動 | 実施後記録 |
| 2.4.11 フォーカスが隠されない | 固定・スティッキー要素（`.compare-table thead th` 等）でフォーカスが隠れない | 手動確認必要 | 実施後記録 |
| 2.5.8 ターゲットのサイズ | 操作対象が最小 24×24 CSS px または十分な間隔を確保 | 自動（CDP）＋手動 | 実施後記録 |
| 4.1.2 名前・役割・値 | スクリーンリーダー（NVDA / VoiceOver 等）での見出し・表・状態読み上げ | **実機SR手動未確認** | 実機スクリーンリーダー確認は要別途実施 |
