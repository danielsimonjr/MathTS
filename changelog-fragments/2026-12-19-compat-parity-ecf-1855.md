### Added

- Compare compat exports, constructors, and factories with mathjs 15.3.0 (#1855).

### Fixed

- The compat `arg` factory rejects implicit Fraction conversion without exposing a Fraction overload (#1855).

- The named compat reviver now restores chains with the exported `Chain` constructor (#1855).
