### Changed

- The standalone arithmetic package now owns its typed operations and factories. The functions package re-exports the same 46 bindings, so both entry points share one implementation. Matrix and linear algebra factories now live in the internal matrix entry. Statistics, comparison and complex factories stay in functions (#2757).
