### Fixed

- **Long numeric text is classified in linear time:** numeric-literal checks, `RootApproximant`, and `readList` no longer slow down on a long digit run that is not a number.
- **`piecewiseExpand` and `expand` read long condition and term text in linear time.**
