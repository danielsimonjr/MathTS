### Changed

- Rename the internal compat, statistics, expression, functions and arithmetic symbols named after mathjs to the `compat` naming scheme (#2669 Part 3, PR B of 3). The statistics `./internal` exports (`bindCompatQuantile`, `createPartitionSelectKernel` and others) are renamed in the export lock and the bundle budget. The five compat-owned public names, mathjs's own public type names, and the `mathjs` JSON type key are unchanged. No behavior change.
