### Fixed

- Set the datatype in native `sparse(data, datatype)` and `sparse(datatype)`. The stored entries are converted to the datatype, as `matrix(data, 'sparse', datatype)` converts them. A datatype that is not a string throws a TypeError. (#1869).
