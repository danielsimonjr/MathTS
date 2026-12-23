### Fixed

- **Long decimal text is read in linear time:** `BigNumber.parse`, `Fraction.parse`, number splitting, radix formatting, and auto-notation trailing-zero stripping no longer slow down on long digit or zero runs. Auto notation still leaves a fraction unchanged when an uppercase `E` exponent follows it.
