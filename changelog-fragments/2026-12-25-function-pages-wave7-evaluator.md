### Added

- **Evaluator branch merges the autograd wave (`#3020`, wave 7, merge 5):** union merge of
  origin/main `fcf714d29` (the autograd function pages, PR #3090) onto
  `docs/function-pages-wave7-evaluator`. The shared generator keeps both sides:
  `CATEGORIES` holds `autograd/(root)` beside `expression/evaluator`, and
  `PACKAGE_ROOT_PAGED_CATEGORIES` holds both pairs with `PACKAGE_ROOT_EXPORTERS` keeping the
  evaluator exporter map. Main's two-pass `selectedFunctions`, the `pagePairIndex` gate and
  the prose-carry `writePage` stay, and the outside-count pin reconciles (`autograd/(root)`
  5, `expression/evaluator` 3, the outside-count assertion 5,866). `docs/api/API.md` keeps
  every detail link of both parents (0 of main's lines lost), and the regeneration is
  byte-equal after the union resolution.

### Added

- **Wave 7 function pages for the evaluator package (#3020):** the three public root functions of the focused re-export package `@danielsimonjr/mathts-evaluator` — `compileExpression`, `compileExpressionWithDeps` and `createEvaluate` — get authored reference pages under `docs/reference/functions/expression/evaluator/`. The generator's new `PACKAGE_ROOT_EXPORTERS` pair map is the root-cause fix for a package-root record whose public listing sits on another package's root entry: the listed check reads the exporter's `docs/api/API.md` section, a name listed only under the record's own package pages nothing, and a name that another package's functions-export record already pages pages nothing either, so the category pages exactly the three `(root)` rows of the re-export package and `evaluate`/`parse` keep their single existing pages. The branch merged `origin/main` (`d8acc34fa`, the wave 7 matrix pages, PR #3089) union-resolved: the generator keeps the `expression/evaluator` pair, `PACKAGE_ROOT_EXPORTERS` and the listed-name gate that also reads the functions-export set, and joins main's two-pass `selectedFunctions` (with the `pagePairIndex` still-unlinked gate), main's prose-carry `writePage`, the matrix generator rules and both lanes' layout allowlist entries. Regeneration (pages + API index) left the merged tree byte-identical; `docs/api/API.md` keeps all 6,538 of main's `reference/functions/` detail links plus the 3 evaluator links. Gates: generator `--check`, function-pages suite 32/32, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` PASS with 0 MUST, prettier clean on every changed file under `tools/`. `bun.lock` stays at blob `57f50cd9`.
