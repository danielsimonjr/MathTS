### Fixed

- **Docs-only CI test selection pins `tools/function-pages/package-root-paged-names.json` (#3092):** a change to that non-`.mjs` tool file previously matched no `tools/test/*.test.mjs` source in the mention scan, so the docs-only runner fail-closed to every such node:test — including the `repo-tools`-driven code-docs gate the Node 22 test job does not install (`spawnSync repo-tools ENOENT`), and the job failed. The runner now selects `tools/function-pages/generate-function-pages.test.mjs` for it.
