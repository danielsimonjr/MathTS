### Performance

- **functions**: Computed never-returned cells in rounded `stirlingS2` (`fillCompactBig`) directly on base-10^7 words in `CompactBigNumberTable` without allocating transient `BigNumber` instances, reducing `S(599, 499)` at precision 64 from ~5.9 s / +533 MB RSS to ~124 ms / +22 MB RSS while preserving MathJS object identity and `.d` mutation semantics (Refs #2641, Refs #1855).
