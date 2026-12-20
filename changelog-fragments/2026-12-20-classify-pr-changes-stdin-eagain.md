### Fixed

- **CI change classifier failed on large pull requests (#1806, #1547):** `tools/ci/classify-pr-changes.mjs` read the changed-path list from stdin with `readFileSync(0)`, which fails with `EAGAIN` once the list is larger than the 64 KiB pipe buffer. The release pull request #1547 changes 1,524 files (about 83 KB), so every CI job on it failed in "Detect changes". The classifier now reads stdin asynchronously, and a regression test pipes a list of more than 100 KiB through a real pipe.
