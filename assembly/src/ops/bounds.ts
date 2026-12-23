/** Compact bounds and overflow guards shared by AssemblyScript kernels. */

const MAX_ELEMS: i64 = 0x0fffffff;

export function failBounds(): void {
  unreachable();
}

export function checkedMul(a: i32, b: i32): i32 {
  if (a < 0 || b < 0) unreachable();
  const p: i64 = (<i64>a) * (<i64>b);
  if (p > MAX_ELEMS) unreachable();
  return <i32>p;
}

export function checkLen(actual: i32, needed: i32): void {
  if (needed < 0 || actual < needed) unreachable();
}

export function checkIdx(idx: i64, len: i32): i32 {
  if (idx < 0 || idx >= (<i64>len)) unreachable();
  return <i32>idx;
}

export function checkMemRange(ptr: usize, count: i32, shift: u32): void {
  if (count < 0) unreachable();
  const bytes: u64 = (<u64>count) << (<u64>shift);
  const limit: u64 = (<u64>memory.size()) << 16;
  const base: u64 = <u64>ptr;
  if (bytes > limit || base > limit - bytes) unreachable();
}

export function checkPairPtr(inPtr: usize, outPtr: usize, n: i32): void {
  checkMemRange(inPtr, n, 3);
  checkMemRange(outPtr, n, 3);
}
