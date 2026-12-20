### Changed

- Removed the forced casts in the statistics-kernels package source and tests (#2691). BigNumber methods are reached through a type guard, matrix `toArray` is read after an `in` check, and the partition-select compare lookup uses the same typed lookup without asserting the typed function's type.
