### Changed

- **Size limits on constructors and sample generators:** sparse matrices reject a row or column count above 100000000, `rss`/`drss` reject more than 1024 states or a nested matrix above 2000000 entries, `lhsdesign`/`lhsnorm` reject a sample above 10000000 entries, and `padarray`, `ArrayResample`, `hilbert2`, `histeq`, and `diags` throw a RangeError before they allocate from a huge size argument.
