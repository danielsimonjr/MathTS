### Fixed

- **Observe a rejected promise produced by an expression:** reading a promise from the scope, or calling a function that returns one, no longer ends the process when the caller ignores the result. Awaiting the same promise still receives the rejection or the fulfilled value.
