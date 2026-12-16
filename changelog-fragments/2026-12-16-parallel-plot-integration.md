### Changed

- **Group parallel tests, plot modules and integration tests by purpose (#2757 PR #43).** Parallel tests follow the modules they cover. Plot separates chart code from rendering code. Plot tests mirror the source folders. Integration tests group packaging and examples separately from parse registration. Every moved file keeps its basename.
