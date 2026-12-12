### Changed

- `functions`: `decimate` now lives in the composite layer beside `filtfilt` (`composite/signal-filter-extra.ts`), because its anti-alias filter reaches the factory `inv`. The native signal modules no longer import `composite/`; the public export is unchanged.
