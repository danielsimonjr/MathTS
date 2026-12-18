### Fixed

- **Pin Vite to 8.3.8 and semver to 7.8.6.** Vite 8.3.5 is affected by GHSA-p4f5-76q4-ffq7, a critical remote-code-execution advisory for a network-exposed development server. semver 7.8.4 is affected by GHSA-rfgr-cjwv-66j6, a moderate regular-expression denial of service in range parsing. Both are pinned through the root overrides.
