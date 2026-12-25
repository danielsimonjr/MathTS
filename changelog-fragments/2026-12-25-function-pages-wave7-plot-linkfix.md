### Reference pages

- Restored the `docs/api/API.md` detail links the wave-7 plot pages displaced: the functions-section `area` and `histogram` rows re-link the geometry and statistics pages (as on `main`), the tensor `scatter` row keeps `tensor.md` instead of plot's page, and the public-API-index generator now decides same-name page collisions without stealing an existing detail link — prefer the record's own package's page, then the single non-package-root page, and fall back to the package docs page.
