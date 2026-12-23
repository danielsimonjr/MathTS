### Fixed

- **Allocation cap for growing results:** `concat`, `kron`, and dense tensor constructors (`zeros`, `ones`, `full`, `empty`, `eye`, `arange`, `linspace`) now throw the same `RangeError` as `zeros` when the result would exceed 100,000,000 elements. Results at or under that size are unchanged.
