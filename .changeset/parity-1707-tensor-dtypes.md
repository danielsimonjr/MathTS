---
'@danielsimonjr/mathts-tensor': minor
---

Add full NumPy 2.5.5 and MATLAB-aligned tensor dtype system (`bool`, `int8`..`int64`, `uint8`..`uint64`, `float16`, `float32`, `float64`, `complex64`, `complex128`, plus `single`, `double`, `intp`, `uintp`, `longdouble`, `clongdouble`), promotion/casting rules (`promoteTypes`, `resultType`, `canCast`, `commonType`), machine limits (`finfo`, `iinfo`, `eps`, `realmax`, `realmin`, `flintmax`, `intmax`, `intmin`), casting/division (`cast`, `typecast`, `idivide`), and predicates/structural helpers (`isinf`, `allfinite`, `anynan`, `isfloat`, `isinteger`, `isreal`, `isscalar`, `shape`, `ndim`), plus `Tensor.astype`, `Tensor.ndim`, `Tensor.size`, `Tensor.itemsize`, `Tensor.nbytes`, `Tensor.fromArray`, `Tensor.eye`, `Tensor.linspace`, `Tensor.get`/`set`/`item`/`toArray`/`toTypedArray`/`real`/`imag` (#1707).
