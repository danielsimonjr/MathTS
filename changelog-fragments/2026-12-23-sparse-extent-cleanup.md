### Changed

- **Sparse and random-model size checks:** the sparse bridge uses `assertSparseExtent` for the constructor, resize, and diagonal paths. `rss` and `drss` keep the 2000000-entry limit and drop the looser generic allocation check.
