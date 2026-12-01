### Fixed

- Native reshape and random matrix generation accept safe integral BigNumber, Fraction and bigint dimensions. Reshape recognizes an exact-valued wildcard and validates the size before converting it to a JavaScript number (#1875).
