### Changed

- **CI non-code tier covers documentation assets under `docs/`:** a pull request that changes only documentation now also counts non-Markdown documentation files under `docs/` (`.html`, `.mermaid`, `.mtsw`, `.csv`, `.tsv`, `.txt`) as documentation, so it skips the build, typecheck, unit test, coverage, browser and benchmark steps. Before, one such file (for example `docs/reference/functions.html`) sent the pull request through the full suite. `.json` files under `docs/` (gate baselines, benchmark records), scripts, changesets and every code path still run the full suite.
