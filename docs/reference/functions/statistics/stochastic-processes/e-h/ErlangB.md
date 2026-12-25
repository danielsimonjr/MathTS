# ErlangB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/queueing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/queueing.ts)

**Surfaces:** functions export

**Usage**

```ts
ErlangB(c: number, a: number): number
```

**See Also:** [`ErlangC`](ErlangC.md) · [`QueueProperties`](../q-s/QueueProperties.md) · [`QueueingNetworkProcess`](../q-s/QueueingNetworkProcess.md) · [`QueueingProcess`](../q-s/QueueingProcess.md)
<!-- END GENERATED -->

Erlang B blocking probability for an M/M/c/c loss system.

## Details

- `ErlangB(c, a)` returns the probability that an arriving job of an `M/M/c/c` system with `c` servers (a non-negative number) and offered traffic `a = lambda / mu >= 0` finds every server busy and is lost.
- Integer `c` up to 10,000,000 uses the exact overflow-free recurrence `B(0, a) = 1`, `B(k, a) = a * B(k-1, a) / (k + a * B(k-1, a))`; a larger or non-integer `c` uses the exact incomplete-gamma continuation.
- `c = 0` returns `1` and `a = 0` returns `0`.

## Examples

### Basic Examples

```ts
ErlangB(2, 1); // => 0.2
ErlangB(3, 0); // => 0
```

## See Also

[`ErlangC`](ErlangC.md) is the delay probability of the system with a waiting room.
