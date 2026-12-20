### Changed

- Remove forced casts from core source and tests (#2691). CI and prepush enforce separate limits for each package so fewer test casts cannot hide new source casts.
- Check the required AssemblyScript exports before the functions loader caches a WASM module.
- Share matrix dispatch and unit conversion logic to keep the existing bundle size limits.
- Preserve the mathjs error message for logarithms of negative bigints on Bun.
- Ratchet cast-budget.json to reflect merged cast cleanups across expression, matrix, arithmetic, trigonometry, functions, and small packages (#2691).
- Ratchet cast-budget.json after merged compat test cleanups (#2859, #2860).
