### Fixed

- **Endless recursion in an expression:** `f(x) = f(x); f(1)` never returned in Safari and Bun, whose engine reuses the stack frame of a call in tail position. It now throws the stack overflow error on every engine, as it did on Node.
