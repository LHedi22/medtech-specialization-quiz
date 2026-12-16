"""Reference implementation of the launch share model M0.

Mirrors packages/engine/src/model.ts. Parity tests require both to agree within 1e-9, so this
file is the independent check on the TypeScript engine, and the starting point for training
M0.1 (prototype shrinkage) and M1 (multinomial logistic regression) later.
"""

from __future__ import annotations

import math

PROGRAMS = ("SE", "CSE", "RE")
BLOCKS = {
    "interests": ("R", "I", "A", "S", "E", "C", "area_SE", "area_CSE", "area_RE"),
    "scenarios": ("scen_SE", "scen_CSE", "scen_RE"),
    "values": ("val_SE", "val_CSE", "val_RE"),
}


def matches(x: dict[str, float], model: dict) -> dict[str, float]:
    out = {}
    for p in PROGRAMS:
        proto = model["prototypes"][p]
        d = 0.0
        for block, feats in BLOCKS.items():
            d += model["blockWeights"][block] * sum(abs(x[f] - proto[f]) for f in feats) / len(feats)
        out[p] = 100 - d
    return out


def shares(x: dict[str, float], model: dict) -> dict[str, float]:
    m = matches(x, model)
    logits = [model["k"] * m[p] for p in PROGRAMS]
    top = max(logits)
    exps = [math.exp(v - top) for v in logits]
    total = sum(exps)
    return {p: e / total for p, e in zip(PROGRAMS, exps)}
