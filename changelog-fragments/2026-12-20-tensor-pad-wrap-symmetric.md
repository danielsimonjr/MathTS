### Fixed

- `pad` (tensor): unknown modes no longer silently fall through to `reflect` and now throw; added NumPy-compatible `'wrap'` and `'symmetric'` modes (pad widths may exceed the axis size); non-constant modes on a zero-size axis now throw instead of returning garbage (#1602)
