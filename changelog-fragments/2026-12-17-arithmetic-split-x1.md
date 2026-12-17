### Changed

- Split arithmetic dispatch into operator families and shared helpers. The existing module re-exports the same API. (#2757 PR #53)

- The deferred leaf closures read the operator holders that each family already fills, so the helpers no longer import the barrel and the runtime cycle count stays at 2. The `arithmetic/dist/internal.js` ceiling moves from 192512 to 196608 for the extra region comments, following the #41 precedent.
