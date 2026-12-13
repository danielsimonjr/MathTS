### Changed

- `functions`: the digital filter design kernels (`firwin`, `butter`, `lfilter`, `sinc` and the IIR design plumbing) moved from `composite/signal-filter-extra.ts` to a separate module (now `signal/filter-design.ts`), so the native signal modules no longer import the composite layer. `lfilterZi` and `filtfilt`, which solve with the factory `inv`, stay in `composite/`. The public surface is unchanged (#2682).
