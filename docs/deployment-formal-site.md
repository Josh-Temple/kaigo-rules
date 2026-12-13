# 公開先の切り分け（2026-11-13 決定・2026-12-13 状況反映）

Kaigo Rules の **正式版（本番）は GitHub Pages** とする。
**Vercel は kaigo-rules では今後使わない**（撤収する）。

- 正式版: https://josh-temple.github.io/kaigo-rules/
- Vercel 版（kaigo-rules.vercel.app）は正式版ではなく、撤収対象。
  終状態はプロジェクト削除とする。旧 Issue や文書内の参照が
  404 になることは許容する。
- kaigo-ops（ops-site）は別プロダクトであり、この決定の対象外
  （従来どおり Vercel へデプロイする）。

## 移行・撤収ステップと現在の進捗

1. **完了**: GitHub Pages の生成・監査スクリプト群とテスト（`prepare_handbook_publication_boundary.py` 等）を `main` へ統合済み。
2. **完了**: Pages ワークフロー（`.github/workflows/kaigo-pages-public-beta-main.yml`）を固定コミット参照から `main` push 追随（`github.sha`）へ移行済み。公開境界監査・`noindex`・出典注意書きを維持して自動デプロイが稼働中。
3. **完了**: `.github/workflows/daily-vercel-production-deploy.yml` を `kaigo-ops` 専用（`workflow_dispatch`）へ切り替え、`kaigo-rules` のデプロイ経路を除去済み。
4. **一部完了（残作業あり）**: GitHub Secret `VERCEL_DEPLOY_HOOK_KAIGO_RULES` は削除済み。Vercel 側の `kaigo-rules` プロジェクト削除のみ必要に応じて確認・完了する。

## 留意事項

- `noindex`（`robots.txt`: `Disallow: /`）は、独立した出典審査が整うまで維持する。
- 未確認の制度情報の扱い（確認状態の区別および隔離候補 522 件の非掲載）は従来方針を変えない。
