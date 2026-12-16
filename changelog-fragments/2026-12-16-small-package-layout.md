### Changed

- **Group AssemblyScript kernels, workerpool kernels and workbook modules by responsibility (#2757 PR #42).** AssemblyScript array kernels move to `array-kernels/`. Workerpool numeric helpers move to `numeric-kernels/`. Workbook modules split into `document/`, `execution/` and `render/`. Tests follow the source folders. Every moved file keeps its basename except the planned workerpool extraction from `index.ts` to `pool.ts`. The original entry re-exports the same public API.
