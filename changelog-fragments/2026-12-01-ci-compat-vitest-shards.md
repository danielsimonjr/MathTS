### Changed

- **CI: the Node test jobs run `compat` as four shards.** `tools/test/run-vitest-node.mjs`
  ran `vitest compat` as one process with one worker. On the 4-CPU runner that process took
  1320 s of the 1933 s of Test (24.x) and 876 s of the 1349 s of Test (22.x), and the other
  pool slots were empty for most of that time. The runner now cuts `compat` into four
  `--shard=k/4` runs in the pool, so every file still runs once.
  `RUN_VITEST_NODE_POOL_SHARDS` (`name=N`, comma separated) sets the count of a package.
