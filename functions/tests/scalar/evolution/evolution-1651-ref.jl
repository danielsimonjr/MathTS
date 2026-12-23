# Run with Julia 1.13.4 and SymbolicRegression.jl 2.7.2:
#   julia --project=<env> evolution-1651-ref.jl
# Writes evolution-1651-ref.json next to this file.
#
# Mutation weights, plugins, the backsolve step and constant merging, computed by the
# functions of SymbolicRegression.jl that its search calls.
using SymbolicRegression
import SymbolicRegression as SR
import SymbolicRegression: Node, eval_tree_array, Population, PopMember
using Pkg

const VERSIONS = Dict(string(d.name) => string(d.version) for d in values(Pkg.dependencies()))
@assert VERSIONS["SymbolicRegression"] == "2.7.2"

const P = SR.CoreModule
const OPTIONS = Options(;
    binary_operators=[+, *, -, /], unary_operators=[sin, exp, abs2], maxsize=20,
    save_to_file=false,
)
const OPS = OPTIONS.operators
const DATASET = Dataset(randn(2, 10), randn(10))

json(x::AbstractFloat) = isfinite(x) ? repr(Float64(x)) : "null"
json(x::Bool) = string(x)
json(x::Integer) = string(x)
json(x::AbstractString) = repr(x)
json(x::AbstractVector) = "[" * join(json.(x), ",") * "]"
json(x::Vector{Pair{String,T}}) where {T} =
    "{" * join(["$(repr(k)):$(json(v))" for (k, v) in x], ",") * "}"

name(m) = string(nameof(typeof(m)))
weight_table(ws) = Pair{String,Float64}[name(m) => w for (m, w) in ws]

out = Pair{String,String}[]
put(key, value) = push!(out, key => json(value))

put("defaultWeights", weight_table(OPTIONS.mutations))

# The weights for one parent. `maxsize` is 7 here, so the last tree is full.
x1, x2 = Node{Float64}(; feature=1), Node{Float64}(; feature=2)
c(v) = Node{Float64}(; val=v)
const PARENTS = [
    "x1" => x1,
    "2.5" => c(2.5),
    "sin(x1)" => sin(x1),
    "1.5 * x1 + 0.5" => c(1.5) * x1 + c(0.5),
    "sin(1.5 * x1 + 0.5) * x2" => sin(c(1.5) * x1 + c(0.5)) * x2,
]
member(tree) = PopMember(DATASET, tree, OPTIONS; deterministic=false)
conditioned = map(PARENTS) do (source, tree)
    weights = Pair{SR.CoreModule.AbstractMutation,Float64}[m => 1.0 for (m, _) in OPTIONS.mutations]
    SR.MutateModule.condition_mutation_weights!(weights, member(tree), OPTIONS, 7, 2)
    source => weight_table(weights)
end
push!(out, "conditioned" => "{" * join(["$(repr(k)):$(json(v))" for (k, v) in conditioned], ",") * "}")

# AdaptiveMutationWeightsPlugin: 40 events, then the factors on equal weights.
event_list = [(1 + (7 * i) % length(OPTIONS.mutations), i % 3 != 0, 1.0, i % 4 == 0 ? 1.5 : 0.75) for i in 1:40]
for (key, plugin) in [
    "adaptive" => AdaptiveMutationWeightsPlugin(),
    "adaptiveStrong" => AdaptiveMutationWeightsPlugin(;
        smoothing=0.3, floor=0.4, adaptation_strength=1.0, reward=:loss
    ),
]
    state = P.init_plugin_state(plugin, OPTIONS, DATASET)
    for (idx, accepted, before, after) in event_list
        event = P.MutationEvent(accepted, before, after, before, after, idx)
        P.on_mutation_end!(state, plugin, OPTIONS.mutations[idx][1], event, DATASET, OPTIONS)
    end
    weights = Pair{SR.CoreModule.AbstractMutation,Float64}[m => 1.0 for (m, _) in OPTIONS.mutations]
    SR.MutateModule.condition_mutation_weights!(weights, state, plugin, nothing, OPTIONS, 20, 2)
    put(key, weight_table(weights))
end
push!(out, "events" => "[" * join(["[$i,$a,$b,$c]" for (i, a, b, c) in event_list], ",") * "]")
put("mutationOrder", [name(m) for (m, _) in OPTIONS.mutations])

# SimulatedAnnealingPlugin: the acceptance factor over the cycles of an iteration.
annealing = SimulatedAnnealingPlugin(; alpha=0.2)
state = P.init_plugin_state(annealing, OPTIONS, DATASET)
factors = Float64[]
for cycle in 1:5
    P.on_cycle_start!(state, annealing, cycle, 5, OPTIONS)
    for (before, after) in [(1.0, 1.1), (1.0, 0.7)]
        context = P.MutationAcceptanceContext(nothing, nothing, before, after)
        push!(factors, P.mutation_acceptance_multiplier(state, annealing, context, OPTIONS))
    end
end
push!(out, "annealing" => "[" * join([isfinite(f) ? repr(f) : "\"Infinity\"" for f in factors], ",") * "]")

# AdaptiveParsimonyPlugin: frequencies after two iterations.
parsimony = AdaptiveParsimonyPlugin()
head = P.init_plugin_state(parsimony, OPTIONS, DATASET)
sizes = [[1, 1, 2, 3, 3, 3, 5, 25], [3, 3, 1, 7, 7, 20]]
for group in sizes, s in group
    SR.AdaptiveParsimonyModule.update_frequencies!(head.rss; size=s)
end
island = P.fork_plugin_state(head, parsimony, DATASET)
sized(n) = foldl((t, _) -> sin(t), 1:(n - 1); init=x1)
put("parsimonyTournament",
    [P.tournament_cost_multiplier(island, parsimony, member(sized(n)), OPTIONS) for n in 1:8])
put("parsimonyAcceptance", [
    P.mutation_acceptance_multiplier(
        island, parsimony, P.MutationAcceptanceContext(member(sized(a)), sized(b), 1.0, 1.0), OPTIONS
    ) for (a, b) in [(3, 1), (1, 3), (7, 4), (2, 2)]
])
rss = SR.AdaptiveParsimonyModule.RunningSearchStatistics(; options=OPTIONS, window_size=30)
rss.frequencies .= [40.0, 2.5, 1.0, 12.0, 3.0, ones(length(rss.frequencies) - 5)...]
SR.AdaptiveParsimonyModule.move_window!(rss)
put("window", rss.frequencies)

# Backsolve: the values that a subtree must have, and the sparse fit.
X = [0.4 1.2 -0.7 2.1 0.9; 1.5 -0.3 0.8 0.25 2.0]
put("columns1", X[1, :])
put("columns2", X[2, :])
inner = x1 * x2
root = exp(c(2.0) * inner - x2) / c(3.0) + sin(x1)
y = [1.5, 0.95, 0.2, 40.0, 0.7]
put("target", y)
values_, valid = SR.EvaluateInverseModule.eval_inverse_tree_array_masked(root, X, OPS, inner, y)
put("inverse", [ok ? v : NaN for (v, ok) in zip(values_, valid)])

theta = [1.0 0.4 1.5 0.16; 1.0 1.2 -0.3 1.44; 1.0 -0.7 0.8 0.49; 1.0 2.1 0.25 4.41; 1.0 0.9 2.0 0.81]
goal = [1.0, 2.5, -1.0, 7.5, 2.0]
for (key, budget, terms, improvement) in
    [("sparse", 20, 8, 1e-3), ("sparseBudget", 8, 8, 1e-3), ("sparseSteep", 20, 8, 0.6), ("sparseOne", 20, 1, 1e-3)]
    coefficients, _ = SR.BacksolveModule.greedy_forward_selection_gram(
        theta' * theta, theta' * goal, sum(abs2, goal);
        term_costs=[3, 3, 3, 5], join_cost=1, budget, max_terms=terms, min_improvement=improvement,
    )
    put(key, coefficients)
end

# Merging of constants in sums and products.
merges = Pair{String,String}[]
for (source, tree) in [
    "2 * (3 * x1)" => c(2.0) * (c(3.0) * x1),
    "(x1 + 2) + 3" => (x1 + c(2.0)) + c(3.0),
    "(x1 - 2) - 3" => (x1 - c(2.0)) - c(3.0),
    "2 - (x1 - 3)" => c(2.0) - (x1 - c(3.0)),
    "sin(2 * (x1 * 0.5)) + 1" => sin(c(2.0) * (x1 * c(0.5))) + c(1.0),
    "2 * x1 + 3 * x1" => c(2.0) * x1 + c(3.0) * x1,
]
    merged = SR.combine_operators(SR.simplify_tree!(copy(tree), OPS), OPS)
    push!(merges, source => string_tree(merged, OPTIONS))
end
put("merged", merges)

open(joinpath(@__DIR__, "evolution-1651-ref.json"), "w") do io
    println(io, "{\"julia\":\"$(VERSION)\",\"SymbolicRegression\":\"$(VERSIONS["SymbolicRegression"])\",")
    println(io, "\"sizes\":", json(collect(Iterators.flatten(sizes))), ",")
    println(io, join(["\"$k\":$v" for (k, v) in out], ",\n"), "}")
end
