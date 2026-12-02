### Fixed

- Set the datatype in native `sparse(data, datatype)` and `sparse(datatype)`. The stored entries are converted to the datatype, as `matrix(data, 'sparse', datatype)` converts them. A datatype that is not a string throws a TypeError, and so does a string first argument with a datatype (`sparse('number', 'number')`), as in mathjs. (#1869).
