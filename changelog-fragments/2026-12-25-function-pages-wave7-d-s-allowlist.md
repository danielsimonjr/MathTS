### Fixed

- The wave 7 merge joined the expression scalar-tree `d-s` bucket with the gpu
  `(root)` `d-s` bucket, so `node tools/test/check-layout.mjs` reported one
  new duplicate-directory error. `tools/test/layout-allowlist.json` documents
  the pair the same way the other letter-bucket duplicates are documented,
  and the checker reports 0 errors again (#3020).
