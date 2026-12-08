### Changed

- **CI non-code track:** a pull request that changes only Markdown or inert repository metadata (`.claude/`, `.vscode/`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.dropboxignore`, `LICENSE*`, `CODEOWNERS`) skips the build, typecheck, test, coverage, browser and benchmark steps (Detect changes output `non_code`, which replaces `docs_only` in every gate). The documentation gates run on Test (22.x) only when a test-read Markdown file changed (`docs_gates`); a changelog fragment or changeset alone no longer triggers them.
