### Changed

- Store never-returned rounded `stirlingS2` BigNumber cache cells in compact typed arrays (`CompactBigNumberTable`) and materialize/retain live `BigNumber` instances only when returned to a caller, preserving MathJS object identity and `.d` mutation visibility while reducing `S(599, 499)` @ precision 64 `heapUsed` delta from +269 MB to +12 MB.
