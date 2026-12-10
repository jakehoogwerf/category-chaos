# Category Chaos 3.0 — Party Edition

## Design direction
Jackbox-inspired school-friendly party game, retaining the purple/lime identity. No paid APIs, real-money purchases, cloud student accounts or gameplay boosts. Keep Game Show mode as the primary experience.

## Release candidate
- Three free starter characters: Bloop, Mush Munch and Byte Bite. Existing coins, owned characters and equipped selection are preserved; no retroactive coin refunds.
- 14 original procedural 3D critters, including Sir Quacksalot (duck), Boo Bop (ghost), Prickles (cactus). Character-specific choreography and mushroom cap articulation.
- Compact dance card with playful quips and 3D or animated baked-portrait fallback; respects reduced motion and browser graphics preferences. The Vault retains model inspection.
- Four cosmetic slots: material colour variants, rig-attached accessories, alternate dance flourishes and decorative effects. Purchases and per-character outfits remain local to the browser; network rosters show the base character, not cosmetic loadouts.
- Simple coin rewards: 20 per completed game, 3 per point, 15 for first place. Historical XP and achievements remain in stored profiles but are no longer part of the main progression.
- Dramatic reveal with suspense, stage lighting, score pop, optional short original audio cues, bonus confetti and dancing podium portraits.
- Private host response counts, confirmed early cutoff and waiting-room removal. A removed guest ID cannot rejoin the same room; clearing browser auth can establish a new guest identity. Removal is disabled after teams are assigned.
- Teacher control centre: four quick-start presets, custom pack editing, opt-out local aggregate session summaries. No new class tournament leaderboards. Student hosting remains open with the approved prompt library.

## Release gates
1. Bake all 14 WebP portraits from actual models into public/portraits. Standard builds must contain all 14. Use the dedicated 3.0 asset-generation workflow on this branch. Do not merge while assets or tests are missing.
2. Pass TypeScript, browser checks, all 14 model budgets and disposable database tests. Manually review desktop/mobile screenshots and actual animations on school hardware.
3. Deploy database/chaos_3_0.sql after confirming student_hosting.sql is installed; deploy matching chaos-lobby and chaos-game functions with JWT verification enabled. No new Supabase project or paid tier. Check no active games before migration.
4. Verify authenticated room creation, PIN joining, new avatars, host-only response counts, early cutoff, classroom display and category guard. Then merge and allow Netlify/GitHub Pages auto-deploy.
5. Verify actual Netlify static portrait URLs, audio opt-in, teacher password, and a real classroom-sized session. Do not claim full classroom load testing from mocks.

The 3.0 migration is not yet deployed. The previously merged custom-category guard was separately applied to the existing production backend.
