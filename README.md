# Voxel Town 6×6

A voxel 3D low-rise town built with [Three.js](https://threejs.org/) and Vite.

## Features

- 6×6 grid of voxel houses, 5–12 floors each, with roads, sidewalks, parks, trees and ponds
- Day/night cycle (60 s): moving sun with shadows, moon, dusk sky tint, fog color sync
- Per-window night lighting: each house has its own share of lit windows (randomized per window via a per-instance `aGlow` attribute)
- Weather: clear / snow / rain (switchable via UI buttons)
- Time-of-day buttons: auto / morning / day / evening / night
- Car traffic on right-hand lanes with headlights and tail lights at night
- Street lamps with dynamic `PointLight`s that turn on at night
- Walk mode: first-person WASD + mouse look, AABB collisions with houses
- Post-processing: bloom, depth of field, camera-motion blur

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Development timeline

The whole scene was implemented in a single session by an AI agent. Active time per stage (MSK, Dec 8, 2026):

| Stage | Interval | Active time |
|---|---|---|
| Project skeleton (scene code, voxel builder) | 21:33–21:36 | ~3 min |
| — network outage while installing deps | 21:36–22:06 | excluded |
| Install, build, first launch + screenshot | 22:07–22:09 | ~2 min |
| Day/night cycle, fog, snow | 22:09–22:12 | ~3 min |
| Weather/time buttons, street lights | 22:12–22:15 | ~3 min |
| Bloom / DoF / motion blur | 22:15–22:17 | ~2 min |
| Walk mode (implementation + build) | 22:17–22:22 | ~4 min |
| — pointer-lock verification blocked, user assisted | 22:22–22:23 | excluded |
| Per-window glow (shader patch) | 22:23–22:25 | ~2 min |
| Car traffic + window randomization | 22:26–22:31 | ~5 min |
| README + GitHub Pages publish | 22:31–23:00 | ~3 min |

**Total active time: ~29 min**, of which ~6 min is waiting for `npm run build` runs (excluded per request). Pure coding + verification: **~20 min**.

## Performance (local inference, measured during the build session)

| Metric | Value |
|---|---|
| Model requests | 115 |
| Total tokens processed | 6 071 787 |
| — cache read (prompt cache hits) | 5 969 240 (98%) |
| — new prompt tokens (prefill) | 32 511 |
| — generated tokens (incl. thinking) | 70 036 |
| Average generation speed | ~60 tok/s (~56 tok/s end-to-end) |
| Prefill speed (uncached tokens) | ~450 tok/s |
| Effective prompt processing (with cache) | ~83 500 tok/s |

## Built with

- **Agent environment:** [pi.dev](https://pi.dev) (pi coding agent harness)
- **Inference / launch engine:** [Kapitsa](https://github.com/nace-ai/kapitsa)
- **Model:** [nace-ai/Qwen4-35B-A3B-MLX-4bit](https://huggingface.co/nace-ai/Qwen4-35B-A3B-MLX-4bit) — 35B MoE (3B active), 4-bit MLX quantization, ~187k context, reasoning level: high
- **Hardware:** MacBook Pro M3 Max, 36 GB RAM (fully local inference)