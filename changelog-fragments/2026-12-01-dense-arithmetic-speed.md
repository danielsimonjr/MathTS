### Improved

- Element-wise addition and scalar multiplication of native dense matrices reuse their shaped storage and avoid copying the inputs. Two CI benchmarks compare three-element matrices with arrays (#1873).
