#!/usr/bin/env python3
"""Small-scale grokking reproduction: modular addition a+b mod P with a
one-layer transformer + AdamW weight decay, pure numpy, CPU.

LOCAL REPRODUCTION EXPERIMENT for the website's interactive figures.
Fixed seeds; raw logs saved to data/curves/. Not a claim to replicate any
paper's exact numbers.

Setup loosely follows Nanda et al. 2301.05217 §3 (one-layer ReLU
transformer, no LayerNorm, untied embeddings, AdamW, full batch, limited
data fraction) with a smaller modulus so it runs on CPU in minutes.

Usage:
  python3 website/scripts/repro_grokking.py                 # default run
  python3 website/scripts/repro_grokking.py --P 31 --steps 30000 --seeds 3
"""
import argparse
import json
import platform
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

W = Path(__file__).resolve().parents[1]
OUT = W / "data" / "curves"


class GrokkNet:
    """One-layer transformer for a+b mod P.

    Sequence: [a, b, '=']; logits read at position 2 over P classes.
    No LayerNorm; embed/unembed untied; H attention heads; MLP hidden m.
    """

    def __init__(self, P, d=64, H=2, m=128, rng=None):
        self.P, self.d, self.H, self.m = P, d, H, m
        self.dh = d // H
        s = 0.02
        self.V = 2 * P + 1
        self.params = {
            "WE": rng.normal(0, s, (self.V, d)),
            "pos": rng.normal(0, s, (3, d)),
            "Win": rng.normal(0, s, (d, m)),
            "bin": np.zeros(m),
            "Wout": rng.normal(0, s, (m, d)),
            "bout": np.zeros(d),
            "WU": rng.normal(0, s, (d, P)),
        }
        for j in range(H):
            self.params[f"WQ{j}"] = rng.normal(0, s, (d, self.dh))
            self.params[f"WK{j}"] = rng.normal(0, s, (d, self.dh))
            self.params[f"WV{j}"] = rng.normal(0, s, (d, self.dh))
            self.params[f"WO{j}"] = rng.normal(0, s, (self.dh, d))
        self.grads = {k: np.zeros_like(v) for k, v in self.params.items()}
        self.no_wd = {"bin", "bout"}

    def forward(self, A, B):
        P, d, H, dh, m = self.P, self.d, self.H, self.dh, self.m
        p = self.params
        N = len(A)
        x0 = np.empty((N, 3, d))
        x0[:, 0] = p["WE"][A] + p["pos"][0]
        x0[:, 1] = p["WE"][P + B] + p["pos"][1]
        x0[:, 2] = p["WE"][2 * P] + p["pos"][2]
        attn = np.zeros((N, d))
        heads = []
        for j in range(H):
            q = x0[:, 2] @ p[f"WQ{j}"]                       # (N,dh)
            K = x0 @ p[f"WK{j}"]                             # (N,3,dh)
            V = x0 @ p[f"WV{j}"]                             # (N,3,dh)
            s_raw = np.einsum("nd,nkd->nk", q, K)
            s = s_raw / np.sqrt(dh)
            s -= s.max(axis=1, keepdims=True)
            e = np.exp(s)
            w = e / e.sum(axis=1, keepdims=True)             # (N,3)
            ctx = np.einsum("nk,nkd->nd", w, V)              # (N,dh)
            attn += ctx @ p[f"WO{j}"]
            heads.append((q, K, V, w, ctx))
        x1 = x0.copy()
        x1[:, 2] += attn
        h = x1[:, 2] @ p["Win"] + p["bin"]
        act = np.maximum(h, 0.0)
        mlp = act @ p["Wout"] + p["bout"]
        x2 = x1[:, 2] + mlp
        logits = x2 @ p["WU"]
        return logits, {"x0": x0, "heads": heads, "x1": x1, "h": h,
                        "act": act, "x2": x2}

    def loss_acc(self, A, B, C):
        logits, cache = self.forward(A, B)
        z = logits - logits.max(axis=1, keepdims=True)
        lse = np.log(np.exp(z).sum(axis=1))
        li = z[np.arange(len(C)), C]
        return float((lse - li).mean()), float((logits.argmax(1) == C).mean()), cache

    def backward(self, A, B, C, cache):
        P, d, H, dh = self.P, self.d, self.H, self.dh
        p, g = self.params, self.grads
        N = len(A)
        logits, _ = self.forward(A, B)
        z = logits - logits.max(axis=1, keepdims=True)
        pr = np.exp(z) / np.exp(z).sum(axis=1, keepdims=True)
        dlogits = pr / N
        dlogits[np.arange(N), C] -= 1.0 / N

        x0, x1, h, act, x2 = cache["x0"], cache["x1"], cache["h"], cache["act"], cache["x2"]
        g["WU"] += x2.T @ dlogits
        dx2 = dlogits @ p["WU"].T
        dx12 = dx2.copy()                       # x2 = x1[:,2] + mlp
        g["Wout"] += act.T @ dx2
        g["bout"] += dx2.sum(0)
        dact = dx2 @ p["Wout"].T
        dh_ = dact * (h > 0)
        g["Win"] += x1[:, 2].T @ dh_
        g["bin"] += dh_.sum(0)
        dx12 += dh_ @ p["Win"].T                # through MLP skip

        dx0 = np.zeros((N, 3, d))
        dx0[:, 2] = dx12                        # identity path x1[:,2] <- x0[:,2]
        dattn = dx12                            # attn output receives same grad
        for j in range(H):
            q, K, V, w, ctx = cache["heads"][j]
            g[f"WO{j}"] += ctx.T @ dattn
            dctx = dattn @ p[f"WO{j}"].T        # (N,dh)
            dV = w[:, :, None] * dctx[:, None, :]        # (N,3,dh)
            g[f"WV{j}"] += np.einsum("nkd,nke->de", x0, dV)
            u = np.einsum("nd,nkd->nk", dctx, V)         # (N,3)
            ubar = (w * u).sum(1, keepdims=True)
            ds = w * (u - ubar) / np.sqrt(dh)            # grad wrt s_raw
            dK = ds[:, :, None] * q[:, None, :]          # (N,3,dh)
            g[f"WK{j}"] += np.einsum("nkd,nke->de", x0, dK)
            dq = np.einsum("nk,nkd->nd", ds, K)
            g[f"WQ{j}"] += x0[:, 2].T @ dq
            dx0[:, 2] += dq @ p[f"WQ{j}"].T
            dx0 += dK @ p[f"WK{j}"].T
            dx0 += dV @ p[f"WV{j}"].T
        # embeddings & positions
        gWE = np.zeros_like(p["WE"])
        np.add.at(gWE, A, dx0[:, 0])
        np.add.at(gWE, P + B, dx0[:, 1])
        gWE[2 * P] += dx0[:, 2].sum(0)
        g["WE"] += gWE
        gpos = np.zeros_like(p["pos"])
        gpos[0] = dx0[:, 0].sum(0)
        gpos[1] = dx0[:, 1].sum(0)
        gpos[2] = dx0[:, 2].sum(0)
        g["pos"] += gpos


class AdamW:
    def __init__(self, net, lr=1e-3, beta1=0.9, beta2=0.98, eps=1e-8, wd=1.0):
        self.p, self.g = net.params, net.grads
        self.lr, self.b1, self.b2, self.eps, self.wd = lr, beta1, beta2, eps, wd
        self.m = {k: np.zeros_like(v) for k, v in self.p.items()}
        self.v = {k: np.zeros_like(v) for k, v in self.p.items()}
        self.t = 0

    def step(self):
        self.t += 1
        c1 = 1 - self.b1 ** self.t
        c2 = 1 - self.b2 ** self.t
        for k in self.p:
            g = self.g[k]
            self.m[k] = self.b1 * self.m[k] + (1 - self.b1) * g
            self.v[k] = self.b2 * self.v[k] + (1 - self.b2) * g * g
            upd = (self.m[k] / c1) / (np.sqrt(self.v[k] / c2) + self.eps)
            if k not in ("bin", "bout") and self.wd > 0:
                upd = upd + self.wd * self.p[k]
            self.p[k] -= self.lr * upd


def make_data(P, frac, seed):
    rng = np.random.default_rng(seed)
    A, B = np.meshgrid(np.arange(P), np.arange(P), indexing="ij")
    A, B = A.ravel(), B.ravel()
    C = (A + B) % P
    n = len(A)
    perm = rng.permutation(n)
    ntr = int(round(frac * n))
    tr, te = perm[:ntr], perm[ntr:]
    return (A[tr], B[tr], C[tr]), (A[te], B[te], C[te])


def run_seed(P, frac, steps, seed, lr, wd, d, H, m, log_every, budget_note=""):
    rng = np.random.default_rng(seed + 10_000)
    (trA, trB, trC), (teA, teB, teC) = make_data(P, frac, seed)
    net = GrokkNet(P, d=d, H=H, m=m, rng=rng)
    opt = AdamW(net, lr=lr, wd=wd)
    curve = {"steps": [], "train_loss": [], "train_acc": [],
             "test_loss": [], "test_acc": [], "weight_sq_norm": []}
    t0 = time.time()
    for step in range(1, steps + 1):
        tl, ta, _ = net.loss_acc(trA, trB, trC)
        net.backward(trA, trB, trC, _)
        opt.step()
        if step % log_every == 0 or step == 1:
            el, ea, _ = net.loss_acc(teA, teB, teC)
            wsn = float(sum((v ** 2).sum() for k, v in net.params.items()
                            if k not in ("bin", "bout")))
            curve["steps"].append(step)
            curve["train_loss"].append(tl)
            curve["train_acc"].append(ta)
            curve["test_loss"].append(el)
            curve["test_acc"].append(ea)
            curve["weight_sq_norm"].append(wsn)
    elapsed = time.time() - t0
    # grok detection: first logged step with train_acc>=0.99 and test_acc>=0.99
    grok_step = None
    fit_step = None
    for s, ta, ea in zip(curve["steps"], curve["train_acc"], curve["test_acc"]):
        if fit_step is None and ta >= 0.99:
            fit_step = s
        if grok_step is None and ta >= 0.99 and ea >= 0.99:
            grok_step = s
            break
    return curve, {"fit_step": fit_step, "grok_step": grok_step,
                   "final_test_acc": curve["test_acc"][-1],
                   "elapsed_s": round(elapsed, 1)}


def grad_check(P=7, d=8, H=2, m=16, seed=0, eps=1e-4):
    """Numerical gradient check on a tiny config."""
    rng = np.random.default_rng(seed)
    net = GrokkNet(P, d=d, H=H, m=m, rng=rng)
    (trA, trB, trC), _ = make_data(P, 0.6, seed)
    trA, trB, trC = trA[:11], trB[:11], trC[:11]
    _, _, cache = net.loss_acc(trA, trB, trC)
    net.backward(trA, trB, trC, cache)
    worst = 0.0
    for k, v in net.params.items():
        g = net.grads[k]
        idx = tuple(rng.integers(0, s) for s in v.shape)
        orig = v[idx]
        v[idx] = orig + eps
        lp, _, _ = net.loss_acc(trA, trB, trC)
        v[idx] = orig - eps
        lm, _, _ = net.loss_acc(trA, trB, trC)
        v[idx] = orig
        num = (lp - lm) / (2 * eps)
        scale = max(abs(num), abs(g[idx]))
        rel = abs(num - g[idx]) / scale if scale > 1e-6 else abs(num - g[idx])
        worst = max(worst, rel)
        if rel > 1e-4:
            print(f"  MISMATCH {k}{idx}: num={num:.6e} ana={g[idx]:.6e} rel={rel:.2e}")
    print(f"grad check: worst relative error = {worst:.3e}")
    return worst


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true", help="run gradient check only")
    ap.add_argument("--P", type=int, default=31)
    ap.add_argument("--frac", type=float, default=0.4)
    ap.add_argument("--steps", type=int, default=30000)
    ap.add_argument("--seeds", type=int, default=3)
    ap.add_argument("--lr", type=float, default=1e-3)
    ap.add_argument("--wd", type=float, default=1.0)
    ap.add_argument("--d", type=int, default=64)
    ap.add_argument("--H", type=int, default=2)
    ap.add_argument("--m", type=int, default=128)
    ap.add_argument("--log-every", type=int, default=100)
    ap.add_argument("--tag", default="main")
    args = ap.parse_args()

    if args.check:
        raise SystemExit(0 if grad_check() < 1e-4 else 1)

    OUT.mkdir(parents=True, exist_ok=True)
    result = {
        "experiment": "repro_grokking_modular_addition",
        "tag": args.tag,
        "date": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "env": {"python": platform.python_version(),
                "numpy": np.__version__, "platform": platform.platform()},
        "hyper": {"P": args.P, "data_frac": args.frac, "steps": args.steps,
                  "lr": args.lr, "wd": args.wd, "d_model": args.d,
                  "heads": args.H, "mlp_hidden": args.m,
                  "optimizer": "AdamW(full-batch)", "beta1": 0.9, "beta2": 0.98,
                  "log_every": args.log_every,
                  "architecture": "1-layer ReLU transformer, no LayerNorm, untied embeddings"},
        "seeds": list(range(args.seeds)),
        "runs": [],
    }
    for s in range(args.seeds):
        curve, summary = run_seed(args.P, args.frac, args.steps, s,
                                  args.lr, args.wd, args.d, args.H, args.m,
                                  args.log_every)
        result["runs"].append({"seed": s, "summary": summary, "curve": curve})
        print(f"seed {s}: fit@{summary['fit_step']} grok@{summary['grok_step']} "
              f"final_test_acc={summary['final_test_acc']:.3f} "
              f"({summary['elapsed_s']}s)", flush=True)
    name = f"repro-P{args.P}-frac{args.frac}-wd{args.wd}-{args.tag}.json"
    (OUT / name).write_text(json.dumps(result), encoding="utf-8")
    print("saved", OUT / name)


if __name__ == "__main__":
    main()
