### Fixed

- `freqz` and `zpk2tf` accept mixed Array and matrix operands through direct calls and expressions. A matrix operand keeps the frequency response vectors boxed. Transfer function coefficients retain their scalar type.
