# Category Chaos — v1 product specification

Status: planned; not yet implemented or tested.

## Experience
Standalone colourful party game with original Chaos Critters. PIN and nickname joining, up to 50 players, individual and shared-answer team modes. Host selects 3–12 categories, round count, duration, difficulty and classic/generous/arcade scoring. Animated letter wheel, private timed answers, category-by-category reveal, all-player leaderboard and animated podium. Combined host/display mode and separate read-only presentation mode.

## Validation
Free dictionary and curated category lists; uncertain answers go to host review. Forgiving spelling, singular/plural duplicate grouping, profanity moderation before public display. Never assume dictionary membership proves category membership.

## Progression
Device-local cosmetics, XP, earnable coins and achievements; no purchases. Original common through mythic cosmetics. Optional host accounts for saved custom packs and cumulative multi-game tournaments. Accessibility settings, reduced motion, audio controls and keyboard navigation.

## Architecture
React, TypeScript, Vite, GitHub Pages and dedicated Supabase PostgreSQL/Realtime if free quota permits. Anonymous authenticated sessions for guests. Server-authoritative phase transitions, deadlines, scoring and room membership. Team answer writes must handle concurrent edits. Reconnection must restore authoritative state. No service-role keys in browser or repository.

## Release gates
RLS and explicit grants, room isolation, no opponent answer visibility before reveal, host-only moderation and score transitions, abuse throttling, expiring rooms, minimal data retention, no student emails required. Test cross-room access, duplicate scoring, concurrent team writes, deadline enforcement, reconnects, accessibility and 50-player load before classroom release. No paid APIs or paid infrastructure without explicit approval.
