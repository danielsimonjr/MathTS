### Changed

- compat: measured the native `lsolve`, `usolve`, `lsolveAll`, `usolveAll` and `lusolve` against mathjs 15.3.0 and pinned the result; the mathjs solver port stays because native treats a 1e-300 pivot as singular, returns -0 from `lusolve`, rejects NaN, refuses a singular system with a zero right side and words its errors differently (#2669).
