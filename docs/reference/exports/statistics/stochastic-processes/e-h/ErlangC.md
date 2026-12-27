# ErlangC

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/queueing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/queueing.ts)

**Surfaces:** functions export

**Usage**

```ts
ErlangC(c: number, a: number): number
```

**See Also:** [`ErlangB`](ErlangB.md) · [`QueueProperties`](../q-s/QueueProperties.md) · [`QueueingNetworkProcess`](../q-s/QueueingNetworkProcess.md) · [`QueueingProcess`](../q-s/QueueingProcess.md)
<!-- END GENERATED -->

Erlang C delay probability `P(W_q > 0)` for an M/M/c queue.

## Details

- `ErlangC(c, a)` returns the probability that an arriving job of an `M/M/c` queue with `c >= 1` servers and offered traffic `a = lambda / mu` must wait.
- It uses the identity `C(c, a) = c * B(c, a) / (c - a * (1 - B(c, a)))` on top of [`ErlangB`](ErlangB.md), so any non-negative real `c` is accepted.
- `a` must not exceed `c` (a RangeError otherwise); `a = c` returns `1` and `a = 0` returns `0`.

## Examples

### Basic Examples

```ts
ErlangC(3, 2); // => 0.44444444444444453
ErlangC(2, 2); // => 1
```

## See Also

[`QueueProperties`](../q-s/QueueProperties.md) reports the steady-state metrics of an [`QueueingProcess`](../q-s/QueueingProcess.md).
