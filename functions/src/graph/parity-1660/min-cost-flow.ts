/**
 * Minimum-cost flow (#1660).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  assertGraphFiniteNumber,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { FlowNetwork } from './flow-network.js';

/** One arc of a transport problem. */
export interface TransportArc {
  readonly from: number;
  readonly to: number;
  readonly capacity: number;
  readonly cost: number;
}

/**
 * Flow on each arc that ships `supply` (positive: source, negative: sink) at minimum total cost,
 * or `null` when the capacities do not allow it. Successive shortest paths with potentials; an arc
 * with a negative cost starts saturated, so its residual arc has a positive cost and cycles of
 * negative cost need no separate step.
 */
export function minimumCostTransport(
  n: number,
  arcs: readonly TransportArc[],
  supply: readonly number[]
): number[] | null {
  const source = n;
  const sink = n + 1;
  const net = new FlowNetwork(n + 2);
  const costs: number[] = [];
  const excess = supply.slice();
  const ids = arcs.map((arc) => {
    // Arc direction in the network is the direction with a non-negative cost.
    if (arc.cost >= 0) {
      costs.push(arc.cost, -arc.cost);
      return net.addArc(arc.from, arc.to, arc.capacity);
    }
    excess[arc.from] -= arc.capacity;
    excess[arc.to] += arc.capacity;
    costs.push(-arc.cost, arc.cost);
    return net.addArc(arc.to, arc.from, arc.capacity);
  });
  let need = 0;
  let scale = 0;
  excess.forEach((x, v) => {
    scale = Math.max(scale, Math.abs(x));
    if (x > 0) {
      need += x;
      costs.push(0, 0);
      net.addArc(source, v, x);
    } else if (x < 0) {
      costs.push(0, 0);
      net.addArc(v, sink, -x);
    }
  });
  for (const arc of arcs) scale = Math.max(scale, arc.capacity);
  const eps = [...supply, ...arcs.map((a) => a.capacity)].every(Number.isInteger)
    ? 0
    : scale * 1e-12;
  const potential = new Array<number>(n + 2).fill(0);
  let shipped = 0;
  while (need - shipped > eps) {
    const { distance, via } = shortestResidualPaths(net, costs, potential, source, eps);
    if (distance[sink] === Infinity) return null;
    const farthest = distance[sink];
    for (let v = 0; v < n + 2; v++) potential[v] += Math.min(distance[v], farthest);
    let amount = need - shipped;
    for (let v = sink; v !== source; v = net.target[via[v] ^ 1]) {
      amount = Math.min(amount, net.residual[via[v]]);
    }
    for (let v = sink; v !== source; v = net.target[via[v] ^ 1]) {
      net.residual[via[v]] -= amount;
      net.residual[via[v] ^ 1] += amount;
    }
    shipped += amount;
  }
  return arcs.map((arc, i) => (arc.cost >= 0 ? net.flow(ids[i]) : arc.capacity - net.flow(ids[i])));
}

/** The vertex of least finite distance that is not done yet, or -1. */
function nearestOpenVertex(distance: readonly number[], done: Uint8Array): number {
  let best = -1;
  let least = Infinity;
  distance.forEach((d, v) => {
    if (d < least && done[v] === 0) {
      least = d;
      best = v;
    }
  });
  return best;
}

/** Dijkstra with reduced costs on the residual network. */
function shortestResidualPaths(
  net: FlowNetwork,
  costs: readonly number[],
  potential: readonly number[],
  source: number,
  eps: number
): { distance: number[]; via: number[] } {
  const distance = new Array<number>(net.size).fill(Infinity);
  const via = new Array<number>(net.size).fill(-1);
  const done = new Uint8Array(net.size);
  distance[source] = 0;
  for (;;) {
    const u = nearestOpenVertex(distance, done);
    if (u === -1) return { distance, via };
    done[u] = 1;
    for (const a of net.head[u]) {
      if (net.residual[a] <= eps) continue;
      const v = net.target[a];
      const reduced = Math.max(0, costs[a] + potential[u] - potential[v]);
      if (done[v] === 0 && distance[u] + reduced < distance[v]) {
        distance[v] = distance[u] + reduced;
        via[v] = a;
      }
    }
  }
}

/** Options for {@link findMinimumCostFlow}. */
export interface MinimumCostFlowOptions {
  /** Amount to ship from the source to the sink. Default: the maximum flow. */
  readonly demand?: number;
  /**
   * Cost of one unit of flow on each edge, in stored order. Default: the edge attribute `cost`,
   * and 1 for an edge without it.
   */
  readonly costs?: readonly number[];
}

/** Result of {@link findMinimumCostFlow}. */
export interface MinimumCostFlowResult {
  /** Total cost, the sum of flow times cost over the edges. */
  readonly cost: number;
  /** Shipped amount: the flow out of the source, or the sum of the positive supplies. */
  readonly value: number;
  /** Flow matrix: `flow[i][j]` is the flow from vertex `i` to vertex `j`. */
  readonly flow: number[][];
  /** Flow on each edge in stored order. On an undirected edge it is negative from `to` to `from`. */
  readonly edgeFlows: number[];
}

/**
 * Minimum-cost flow (Wolfram `FindMinimumCostFlow`).
 *
 * With a source and a sink: among the maximum flows (or the flows of value `demand`) one with the
 * smallest cost. With a list of supplies (positive: the vertex ships, negative: it receives, sum
 * zero): the cheapest flow that satisfies all of them.
 *
 * The capacity of an edge is its `capacity`, or its weight when it has none, as for `maxFlow` and
 * `edgeCapacity`. An undirected edge can carry flow either way. A cost can be negative on a directed
 * edge.
 *
 * @param input - Graph object or square adjacency matrix
 * @param sourceOrSupplies - Source vertex, or one supply per vertex
 * @param sink - Sink vertex (source and sink form)
 * @param options - Demand and edge costs
 * @returns Cost, value and flows
 * @throws RangeError if the capacities cannot carry the demand or the supplies
 *
 * @example
 * const g = digraph([{ from: 0, to: 1, capacity: 2, attributes: { cost: 3 } }]);
 * findMinimumCostFlow(g, 0, 1).cost; // 6
 */
export function findMinimumCostFlow(
  input: GraphInput,
  source: GraphNodeRef,
  sink: GraphNodeRef,
  options?: MinimumCostFlowOptions
): MinimumCostFlowResult;
export function findMinimumCostFlow(
  input: GraphInput,
  supplies: readonly number[],
  options?: Pick<MinimumCostFlowOptions, 'costs'>
): MinimumCostFlowResult;
export function findMinimumCostFlow(
  input: GraphInput,
  sourceOrSupplies: GraphNodeRef | readonly number[],
  sink?: GraphNodeRef | MinimumCostFlowOptions,
  options?: MinimumCostFlowOptions
): MinimumCostFlowResult {
  const fn = 'findMinimumCostFlow';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const supplyForm = Array.isArray(sourceOrSupplies);
  const settings = (supplyForm ? (sink as MinimumCostFlowOptions) : options) ?? {};
  const arcs = transportArcs(fn, g, settings.costs);
  const supply = new Array<number>(n).fill(0);
  let value = 0;
  if (supplyForm) {
    const given = sourceOrSupplies as readonly number[];
    if (given.length !== n) throw new RangeError(`${fn}: expected ${n} supplies`);
    given.forEach((x, v) => {
      assertGraphFiniteNumber(fn, 'supply', x);
      supply[v] = x;
      if (x > 0) value += x;
    });
    const total = given.reduce((a, b) => a + b, 0);
    if (Math.abs(total) > 1e-12 * Math.max(1, value)) {
      throw new RangeError(`${fn}: the supplies must sum to zero (they sum to ${total})`);
    }
  } else {
    if (typeof sink !== 'number' && typeof sink !== 'string') {
      throw new TypeError(`${fn}: a sink vertex is required`);
    }
    const s = resolveNodeIndex(fn, g, sourceOrSupplies as GraphNodeRef);
    const t = resolveNodeIndex(fn, g, sink);
    if (s === t) throw new RangeError(`${fn}: source and sink must be different vertices`);
    if (settings.demand === undefined) {
      const net = new FlowNetwork(n);
      for (const arc of arcs) net.addArc(arc.from, arc.to, arc.capacity);
      value = net.maxFlow(s, t);
    } else {
      assertGraphFiniteNumber(fn, 'demand', settings.demand);
      if (settings.demand < 0) throw new RangeError(`${fn}: demand must be non-negative`);
      value = settings.demand;
    }
    supply[s] = value;
    supply[t] = -value;
  }
  const flows = minimumCostTransport(n, arcs, supply);
  if (flows === null) {
    throw new RangeError(`${fn}: the edge capacities cannot carry the required flow`);
  }
  if (!g.directed) {
    // Opposite flows on one free edge cancel.
    for (let i = 0; i < flows.length; i += 2) {
      const both = Math.min(flows[i], flows[i + 1]);
      flows[i] -= both;
      flows[i + 1] -= both;
    }
  }
  const flow = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  let cost = 0;
  arcs.forEach((arc, i) => {
    cost += flows[i] * arc.cost;
    flow[arc.from][arc.to] += flows[i];
  });
  const edgeFlows = g.directed ? flows : g.edges.map((_, i) => flows[2 * i] - flows[2 * i + 1]);
  return { cost, value, flow, edgeFlows };
}

/** One arc per directed edge, and a forward and a backward arc per undirected edge. */
function transportArcs(fn: string, g: Graph, costs: readonly number[] | undefined): TransportArc[] {
  if (costs !== undefined && (!Array.isArray(costs) || costs.length !== g.edges.length)) {
    throw new RangeError(`${fn}: costs must have one entry per edge (${g.edges.length})`);
  }
  const arcs: TransportArc[] = [];
  g.edges.forEach((e, i) => {
    const capacity = e.capacity ?? e.weight;
    if (capacity < 0) throw new RangeError(`${fn}: edge capacities must be non-negative`);
    const cost = costs?.[i] ?? e.attributes?.cost ?? 1;
    if (typeof cost !== 'number') throw new TypeError(`${fn}: an edge cost must be a number`);
    assertGraphFiniteNumber(fn, 'cost', cost);
    arcs.push({ from: e.from, to: e.to, capacity, cost });
    if (!g.directed) {
      if (cost < 0) {
        throw new RangeError(`${fn}: the cost of an undirected edge must be non-negative`);
      }
      arcs.push({ from: e.to, to: e.from, capacity, cost });
    }
  });
  return arcs;
}
