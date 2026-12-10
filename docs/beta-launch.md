# Category Chaos — beta launch

## Setup
1. In Supabase project riczgiakpyrljybnygwk, Authentication settings, enable anonymous sign-ins. Review authentication rate limits and abuse protection before classroom use.
2. In GitHub repository Settings > Pages, select GitHub Actions as source.
3. Run the Pages deployment workflow manually from Actions.
4. Open https://jakehoogwerf.github.io/category-chaos/ after deployment succeeds.

## Acceptance tests
Use separate browser profiles or devices for host and each player; ordinary tabs share authentication.
- Create a room, join with two distinct nicknames, open classroom display.
- Complete individual and team games; verify deadline, duplicate scoring, private review and final standings.
- Refresh a player during a round and verify session recovery.
- Verify cosmetic purchases, saved packs and tournament recording.
- Test keyboard navigation, reduced motion and phone layouts.
- Test 50 concurrent players before classroom rollout; monitor free-tier quotas.
- Check guest authentication and API errors in Supabase logs.

## Known limitations
This is a beta, not a classroom-ready release. Local profiles and teacher data are browser-specific. Word validation is limited; host review is necessary. Polling is used instead of Realtime. Full profanity filtering, synchronized reveal, cloud teacher accounts, conflict recovery and load tests remain outstanding. Do not enter sensitive student information. No paid services are required for the intended free-tier beta, subject to quotas.
