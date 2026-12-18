/** Collapse `(expr)*(expr)` → `(expr)^2`, including chained products. */
export function collapseIdenticalFactors(expr: string): string {
  let prev = '';
  let r = expr.trim();
  while (r !== prev) {
    prev = r;
    r = r.replace(/\(([^()]+)\)\s*\*\s*\(\1\)/g, '($1)^2');
    const m = r.match(/^(\w+)\s*\*\s*\1$/);
    if (m) r = `${m[1]}^2`;
  }
  return r;
}
