### Fixed

- `clamp` and `sigmoid` apply elementwise to native matrix collections and nested Arrays in direct and expression calls. They keep the storage of a dense or sparse matrix operand.
