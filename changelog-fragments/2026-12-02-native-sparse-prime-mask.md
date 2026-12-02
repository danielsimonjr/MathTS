### Fixed

- Native sparse inputs to `isPrime` return a boxed dense boolean mask. Implicit zeros and stored composites both produce `false`.
