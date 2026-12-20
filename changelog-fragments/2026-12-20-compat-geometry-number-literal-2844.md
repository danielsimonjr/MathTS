### Changed

- Moved the mathjs 2D line-intersection kernel into `@danielsimonjr/mathts-geometry`, which now exposes `createIntersection2d` on `./internal`, and moved the mathjs number-literal reader into `@danielsimonjr/mathts-functions`, which now exposes `selectedNumberOfText` on `./internal/factories`; `compat/src` now delegates to both instead of keeping its own copies (#2844).
