# Reviewing extracted data types

This repository-only command reads validated schema 1 JSON from Lean 4.37.1.
It writes TypeScript data types and guards to stdout. It neither evaluates
the source nor implements the original functions. From the repository root
with Node 24 and built MathTS core, run

```sh
node lean/tools/Extract/type-map.mjs \
  --input lean/tests/fixtures/lean-types.json \
  --decl TypeFixture.envelope,TypeFixture.words,TypeFixture.signed,TypeFixture.restricted,TypeFixture.impossible,TypeFixture.zero,TypeFixture.nested \
  --repository https://github.com/danielsimonjr/MathTS --commit 'working tree' --license MIT
node lean/tools/Extract/check-types.mjs
```

Use real source provenance when reviewing other inputs. Supply each named
data declaration and all its constructor declarations in the extraction.
The check compares formatted source against a static module and exercises
that reviewed module. Add `--live` to the check command with `LEAN_SYSROOT`
and Bubblewrap installed to independently compile and compare the 17
declarations in [TypeFixture.lean](fixtures/TypeFixture.lean).

Selection index `i` determines `Argsi` (a tuple when parameters exist) and
`Resulti` for a definition or opaque signature. Named types use `Data0`,
`Data1` and so on in dependency order. Prefix a type name with `is` to
check its runtime representation. For example, `isArgs3([7n])` passes the
subtype check while `isArgs3([8n])` fails. The ranges are enforced by
guards, so static assignment alone cannot establish membership.

| Lean                                     | Review representation                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Nat, Int, UInt and Int widths 8/16/32/64 | bigint with the appropriate sign and range checks                                                                  |
| Fin n, BitVec w                          | bigint in the half-open interval starting at zero and ending at n or 2^w. Fin 0 is empty and BitVec 0 admits zero. |
| {n : Nat // n < k}                       | bigint below a literal upper bound, using the standard Nat order                                                   |
| Rat, Bool                                | MathTS Fraction with positive denominator, boolean                                                                 |
| String, Char                             | well-formed UTF-16 string, exactly one Unicode scalar for Char                                                     |
| Option T                                 | empty tuple for none, singleton tuple for some. This preserves nested options.                                     |
| List, Array, Prod                        | dense readonly arrays, binary readonly tuple for Prod                                                              |
| Structure                                | interface with fields in constructor order                                                                         |
| Inductive                                | union tagged by constructor suffix with a positional args tuple                                                    |

The tool rejects unknown, dependent, guarded, implicit, polymorphic and
recursive shapes outside the listed subset. It requires simple ASCII field
and constructor labels of at most 64 characters. It permits at most 64
selections, 512 mapped type expressions, 12 levels of named data, 32
constructors per type and 32 parameters per signature. Literal bounds
have at most 80 decimal digits and BitVec widths are at most 256.
The extractor schema limits still apply.

Guards expect ordinary in-memory data and trusted Fraction instances.
Fields must be own data properties. Extra record properties are ignored.
Each check allows 4,096 field or element visits including variant attempts
and at most 65,536 UTF-16 units per string. A guard can reject larger valid
values. It supplies no proof of equivalence or safety for hostile proxies.
