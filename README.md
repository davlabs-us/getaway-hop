# 🍩 GETAWAY HOP

A retro lane-crossing arcade game. You just swiped the **Chief's Golden Donut** from the police station. Now hop across five lanes of patrol traffic, ride the logs, barges and rubber ducks across the canal, and stash the loot in all five safe houses before time runs out.

**▶ Play it:** https://davlabs.us/getaway-hop/

Pure HTML5 canvas + vanilla JS. No build step, no assets: every sprite is drawn in code and every sound is synthesized with WebAudio.

## Make your crook

Before each run, customize your character: **skin tone**, **hair color**, **outfit**, and **hat** (cap, beanie, top hat, headphones, bandana). Your look is saved in the browser.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Hop |
| Enter / Space | Start |
| P / Esc | Pause |
| M | Mute |

On phones: swipe to hop, tap to hop forward, or use the on-screen buttons.

## The street

- **Black-and-white cruisers**, **white patrol SUVs**, **paddy wagons**, **motorcycle cops**, and blazing-fast **unmarked interceptors** fill the road.
- **The canal**: ride logs and barges. Rubber ducks are rideable too, but some of them **dive**. Watch for them sinking!
- **Safe houses**: five garages along the top wall. Land squarely in an empty one.
  - A **golden donut** sometimes appears in a garage: grab it for +200.
  - From level 2, a **cop sometimes waits inside** a garage. Don't hop in!
- From level 3, a **K-9 unit** patrols the median sidewalk.
- Every level gets faster.

## Scoring

| Thing | Points |
| --- | --- |
| Each new row reached | 10 |
| Reaching a safe house | 50 + 10 per second left |
| Golden donut bonus | 200 |
| All five safe houses | 1000 |

Extra life at 10,000 points.

## Run locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## License

MIT
