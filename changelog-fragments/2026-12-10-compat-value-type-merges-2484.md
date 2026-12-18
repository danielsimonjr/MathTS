### Fixed

- compat: `FunctionNode`, `RelationalNode`, `Help` and `ResultSet` are now usable as types as well as values, as in mathjs 15.3.0. `new FunctionNode(...)` and `new RelationalNode(...)` return typed nodes, and `isFunctionNode`, `isRelationalNode` and `isHelp` narrow to them (Refs #2484, Refs #1855).
