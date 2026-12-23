# Run with Julia 1.13.4 and SymbolicRegression.jl 2.7.2 (the engine of PySR 2.7.3):
#   julia --project=<env with SymbolicRegression, ForwardDiff, DynamicQuantities> nonsmooth-operators-1646-ref.jl
# Writes nonsmooth-operators-1646-ref.json next to this file.
#
# Values: SymbolicRegression's own operator functions, or Julia Base (max, min, mod, ceil, ...).
# Partials: ForwardDiff.jl, the automatic differentiation SymbolicRegression uses for its operators.
# Dimensions: `violates_dimensional_constraints` for `op(args...)` against a list of output units.
using SymbolicRegression
import SymbolicRegression as SR
import ForwardDiff
import DynamicQuantities
using Pkg

const OP = SR.CoreModule.OperatorsModule
const VERSIONS = Dict(string(d.name) => string(d.version) for d in values(Pkg.dependencies()))
@assert VERSIONS["SymbolicRegression"] == "2.7.2"

num(x::Real) = isnan(x) ? "NaN" : isinf(x) ? (x > 0 ? "Infinity" : "-Infinity") : x === -0.0 ? "-0" : Float64(x)
json(x::AbstractString) = "\"" * x * "\""
json(x::Bool) = string(x)
json(x::Real) = isinteger(x) && abs(x) < 1e15 ? string(Int(x)) : repr(Float64(x))
json(x::AbstractVector) = "[" * join(json.(x), ",") * "]"
json(x::AbstractVector{<:Pair}) = "{" * join(("\n" * json(k) * ":" * json(v) for (k, v) in x), ",") * "}"

const UNARY = Pair{String,Function}[
    "ceil" => ceil, "floor" => floor, "round" => round, "sign" => sign,
    "relu" => OP.relu, "atanh_clip" => OP.atanh_clip,
]
const BINARY = Pair{String,Function}[
    "max" => max, "min" => min, "mod" => mod,
    "greater" => OP.greater, "greater_equal" => OP.greater_equal,
    "less" => OP.less, "less_equal" => OP.less_equal,
    "logical_and" => OP.logical_and, "logical_or" => OP.logical_or, "cond" => OP.cond,
]
const TERNARY = Pair{String,Function}["clamp" => clamp, "fma" => fma, "muladd" => muladd]

const X1 = [-3.7, -2.5, -1.5, -1.0, -0.5, -0.3, 0.0, 0.3, 0.5, 1.0, 1.5, 2.5, 3.5, 1e6 + 0.5, NaN, Inf, -Inf]
const X2 = [-5.5, -3.0, -1.0, 0.0, 0.25, 1.0, 3.0, 7.25, NaN, Inf, -Inf]
const X3 = [(-2.0, -1.0, 1.0), (0.25, -1.0, 1.0), (3.5, -1.0, 1.0), (1.0, -1.0, 1.0), (-1.0, -1.0, 1.0),
    (0.5, 2.0, 1.0), (1.5, 2.0, 1.0), (NaN, -1.0, 1.0), (Inf, -1.0, 1.0), (1.5, -2.25, 0.125)]

partials(f, args) = ForwardDiff.gradient(v -> f(v...), collect(Float64, args))
row(f, args) = [collect(num.(args)), num(f(Float64.(args)...)), collect(num.(partials(f, args)))]
rows(f, points) = [row(f, p) for p in points]

values_section = vcat(
    [n => rows(f, [(x,) for x in X1]) for (n, f) in UNARY],
    [n => rows(f, vec([(x, y) for y in X2, x in X2])) for (n, f) in BINARY],
    [n => rows(f, X3) for (n, f) in TERNARY],
)

# --- dimension rules ------------------------------------------------------------------
const UNITS = ["m", "s", "1"]
const OUTS = ["m", "s", "1", "m*s"]
function dimension_rows(f, arity)
    options = Options(; operators=OperatorEnum(arity => (f,)), save_to_file=false)
    out = Any[]
    for units in Iterators.product(ntuple(_ -> UNITS, arity)...)
        X = [1.5 + 0.25i for i in 1:arity, _ in 1:3]
        accepted = String[]
        for y in OUTS
            dataset = Dataset(X, ones(3); X_units=collect(units), y_units=y)
            leaves = [Node{Float64,3}(; feature=i) for i in 1:arity]
            tree = Node{Float64,3}(; op=1, children=ntuple(i -> leaves[i], arity))
            SR.DimensionalAnalysisModule.violates_dimensional_constraints(tree, dataset, options) ||
                push!(accepted, y)
        end
        push!(out, Any[collect(units), accepted])
    end
    return out
end
dimension_section = Pair{String,Any}[]
for (arity, table) in ((1, UNARY), (2, BINARY), (3, TERNARY)), (n, f) in table
    push!(dimension_section, n => dimension_rows(f, arity))
end

open(joinpath(@__DIR__, "nonsmooth-operators-1646-ref.json"), "w") do io
    print(io, json(Pair{String,Any}[
        "julia" => string(VERSION),
        "SymbolicRegression" => VERSIONS["SymbolicRegression"],
        "ForwardDiff" => VERSIONS["ForwardDiff"],
        "values" => values_section,
        "dimensions" => dimension_section,
    ]))
    print(io, "\n")
end
