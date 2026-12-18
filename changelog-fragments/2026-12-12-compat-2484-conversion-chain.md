### Fixed

- compat: the chain methods `numeric(outputType)` and `index()` hold the declared result (`bigint`, `BigNumber`, `Fraction`, `number`, `Index`) instead of a wide union or the open chain, as mathjs 15.3.0 declares and both runtimes return (Refs #2484, Refs #1855).
