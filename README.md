# Hobart Rampage: actor patch sources

The split source tree of the original app was not available, so every actor
(witch, Gruffalo, stickman) is added by patching the built HTML.

- `src.html`: the base file (Hobart_Rampage_5.html)
- `blocks/`: actor code (gruff_block.js, stick_block.js) and shared helpers (common_block.js)
- `assets/`: optimised GLBs, embedded as base64 by patch.py
- `tools/`: model prep scripts (gltf-transform + meshoptimizer + sharp)
- `patch.py` / `build.sh`: apply the patches and build; the paths inside are absolute
  (/home/claude/work, /home/claude/test) and need editing for a new machine
- `tests/`: headless Playwright checks (chromium, swiftshader, three@0.160.0 served on :8123)
  run7 = stickman laser, run11 = four-actor autopilot, run13 = target/separation/shadow checks,
  run14 = laser blocking

Note: the witch code lives inside src.html, not in blocks/.
