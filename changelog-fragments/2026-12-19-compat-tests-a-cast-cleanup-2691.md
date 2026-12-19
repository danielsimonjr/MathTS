### Changed

- Replace forced casts in compat parity, factory, and dispatch tests with runtime checks and typed interfaces to catch API mismatches (#2691).
- Check the exact error for an unbounded range without exhausting memory in the mathjs reference call.
