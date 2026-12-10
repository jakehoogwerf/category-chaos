---
name: chaos-critter-art
description: Design, model, animate and visually verify Category Chaos creatures in the existing Three.js WebGL stack.
---
# Creature production
External references (read before relevant work; source blob IDs are audit references, not installed plugins):
- https://github.com/CloudAI-X/threejs-skills/blob/HEAD/skills/threejs-geometry/SKILL.md (blob 7c1f17b11aa345f94face1ec7033c45b560dc8b2)
- https://github.com/emiliodominguez/threejs-skills/blob/HEAD/skills/threejs-model-inspect/SKILL.md (blob 1e119d950e593fcf122f3da01a19eb2df4963cca)
- https://github.com/cesartevisual/threejs-skills/blob/HEAD/skills/threejs-testing/SKILL.md (blob c2f3386773c1db756316566817666557cc696819)
- https://github.com/alton47/threejs-skills/blob/HEAD/skills/threejs-materials/SKILL.md (blob 24f07f0ce53f9cad6fa2ce1e71970b1814a99dbc)
- https://github.com/wolffe/three.js-skills/blob/HEAD/skills/geometry/procedural-geometry/SKILL.md (blob 51bf7129d58c11798d30168ab180705620b9c446)
- https://github.com/JulienDelquignies/three-js-aaa-agent-skill — inaccessible (404); do not assume its contents.
## Workflow
1. Define silhouette, facial proportions, palette, material story and animation personality. Rarity changes silhouette, not merely hue.
2. Build continuous profiles, swept tapered appendages, bevelled shapes and purposeful details. Reuse geometry/materials. Keep meshes under 30k triangles and 100 draw calls per character as initial targets.
3. Use the installed Three.js r176 APIs; WebGL2 only; no paid generators, external runtime assets or WebGPU-only code. Review upstream docs against pinned version.
4. Preserve avatar IDs, purchases, server allowlist, and gameplay. Use independent limb pivots and time-based motion. Account for reduced motion and unsupported GPU.
5. Frame from model bounds, capture front/side/back and a dance pose in a real browser, check console errors, count triangles and draw calls, test narrow viewport and fallback. Do not mark visually approved from a successful compilation alone.
6. Develop on a separate branch; merge only after build and visual review. Record limitations explicitly.
