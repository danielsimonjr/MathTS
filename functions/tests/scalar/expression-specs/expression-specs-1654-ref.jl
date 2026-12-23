# Run with Julia 1.13.4 and SymbolicRegression.jl 2.7.2:
#   julia --project=<env> expression-specs-1654-ref.jl
# Writes expression-specs-1654-ref.json next to this file.
#
# Templates, composable expressions, shared subexpressions, Float32 / Float16 / complex
# evaluation and dimension checks, all computed by SymbolicRegression.jl.
using SymbolicRegression
using SymbolicRegression: D
using SymbolicRegression.DimensionalAnalysisModule: violates_dimensional_constraints
import SymbolicRegression: GraphNode, count_nodes, Node, eval_tree_array
using Pkg

const VERSIONS = Dict(string(d.name) => string(d.version) for d in values(Pkg.dependencies()))
@assert VERSIONS["SymbolicRegression"] == "2.7.2"

const OPTIONS = Options(;
    binary_operators=[+, -, *, /], unary_operators=[sin, cos, exp, sqrt], save_to_file=false
)
const OPS = OPTIONS.operators
const NAMES = ["x1", "x2", "x3"]
const X = [
    0.3 1.7 -0.8 2.25 0.9
    1.1 -0.4 0.6 3.5 -2.2
    2.0 1.0 3.0 2.0 1.0
]

json(x::Real) = isfinite(x) ? repr(Float64(x)) : "null"
json(x::Complex) = "[$(json(real(x))),$(json(imag(x)))]"
json(x::AbstractVector) = "[" * join(json.(x), ",") * "]"
json(x::AbstractString) = repr(x)
json(x::Integer) = string(x)
json(x::Bool) = string(x)

out = Dict{String,String}()

# Composable expressions.
arg(i) = ComposableExpression(Node{Float64}(; feature=i); operators=OPS, variable_names=NAMES)
x1, x2 = arg(1), arg(2)
f = sin(x1 * 1.5) + x1 * x2
g = x1 * x1 - 0.25
row(i) = X[i, :]
two = ComposableExpression(Node{Float64}(; val=2.0); operators=OPS, variable_names=NAMES)
out["composed"] = json(f(g, sin(x2))(row(1), row(2)))
out["composedNumber"] = json(f(x2, two)(row(1), row(2)))
out["derivative1"] = json(D(f, 1)(row(1), row(2)))
out["derivative2"] = json(D(f, 2)(row(1), row(2)))

# Templates: parameters, a parameter by category, a partial derivative and a local value.
fill_template(spec, parts, parameters) = TemplateExpression(
    parts; structure=spec.structure, operators=OPS, variable_names=NAMES, parameters
)
plain = @template_spec(expressions = (f, g)) do x1, x2, x3
    a = f(x1, x2)
    a * a + sin(g(x3))
end
out["template"] = json(fill_template(plain, (; f, g), nothing)(X))
fitted = @template_spec(expressions = (f, g), parameters = (p=3, q=1)) do x1, x2, x3
    p[x3] * g(x1 * x1) + q[1] * f(x1, x2)
end
out["templateParameters"] = json(
    fill_template(fitted, (; f, g), (; p=[2.0, -1.5, 0.5], q=[0.75]))(X)
)
slope = @template_spec(expressions = (f,)) do x1, x2, x3
    D(f, 1)(x1, x2) - x3
end
out["templateDerivative"] = json(fill_template(slope, (; f), nothing)(X))

# Shared subexpressions.
s = GraphNode{Float64}(; feature=1) * GraphNode{Float64}(; feature=2) + 1.0
s = sin(s)
shared = s * s + cos(s)
out["graphValues"] = json(eval_tree_array(shared, X, OPS)[1])
out["graphNodes"] = json(count_nodes(shared))
out["treeNodes"] = json(count_nodes(shared; break_sharing=Val(true)))

# Reduced precision.
function real_tree(T)
    a, b = Node{T}(; feature=1), Node{T}(; feature=2)
    return (a * T(1.1) + b / T(3)) * a - sqrt(b * b + T(0.7)) * sin(a)
end
for T in (Float32, Float16)
    out["values$T"] = json(eval_tree_array(real_tree(T), T.(X), OPS)[1])
end

# Complex numbers.
const Z = [
    0.3+1.0im -1.2+0.4im 0.0-0.8im 2.0+0.1im
    1.5-0.2im 0.7+0.7im -0.6+0.3im 0.05-1.1im
]
function complex_tree(T)
    a, b = Node{T}(; feature=1), Node{T}(; feature=2)
    return exp(a * T(0.5 - 0.25im)) / b + sin(a - b) * sqrt(b) - cos(a * a)
end
for (name, T) in (("complex128", ComplexF64), ("complex64", ComplexF32))
    out[name] = json(eval_tree_array(complex_tree(T), T.(Z), OPS)[1])
end

# Units: whether an equation for a target in m/s^2 has the right dimension.
a, b, c = Node{Float64}(; feature=1), Node{Float64}(; feature=2), Node{Float64}(; feature=3)
dataset = Dataset(X, X[1, :]; X_units=["m", "s", "km/h"], y_units="m/s^2")
violates(tree) = violates_dimensional_constraints(tree, dataset, OPTIONS)
out["units"] = "{" * join(
    [
        "$(repr(k)):$(!violates(t))" for (k, t) in [
            "x1 / (x2 * x2)" => a / (b * b),
            "x3 / x2" => c / b,
            "x1 / x2" => a / b,
            "x3 * x3 / x1" => c * c / a,
            "x1 / (x2 * x2) + x3 / x2" => a / (b * b) + c / b,
            "x1 + x3" => a + c,
            "x3 / x2 - x1" => c / b - a,
        ]
    ],
    ",",
) * "}"

open(joinpath(@__DIR__, "expression-specs-1654-ref.json"), "w") do io
    println(io, "{\"julia\":\"$(VERSION)\",\"SymbolicRegression\":\"$(VERSIONS["SymbolicRegression"])\",")
    println(io, "\"columns\":[", join([json(X[i, :]) for i in 1:3], ","), "],")
    println(io, "\"complexColumns\":[", join([json(Z[i, :]) for i in 1:2], ","), "],")
    println(io, join(["\"$k\":$(out[k])" for k in sort(collect(keys(out)))], ",\n"), "}")
end
