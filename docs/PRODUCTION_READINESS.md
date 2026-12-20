# FrameForge production readiness

Last reviewed: 2026-12-19

## What works today

- Responsive creative brief UI.
- Server-side deterministic storyboard planner.
- Hindi, Hinglish and English draft narration.\n- Target-audience direction (students, customers or general public).\n- Narrator voice direction (match character, female, male or neutral); this is direction text only, not synthesized audio.\n- 8–12 scenes for 1–2 minute plans, with shorter plans using fewer scenes.
- Scene timing, shot direction, camera movement, image prompt drafts and sound direction.
- Browser-local project save/open/delete (up to 30 projects per browser).
- JSON, Markdown shotlist and SRT draft exports.
- Read-only integration status endpoint that does not reveal secret values.
- CI workflow for lint, TypeScript, production build and API tests.

## What is not implemented

This repository is not yet an end-to-end AI video generator. It currently does not provide:

- LLM-generated scripts or storyboards.
- Generated image assets or persistent character-reference management.
- Text-to-speech audio files.
- Full-length multi-scene video assembly, a rendering worker or downloadable MP4.
- Video generation requires a Runway Dev account, a server-side `RUNWAYML_API_SECRET`, and provider credits. The adapter starts and checks one 5-second text-to-video clip for the selected scene; it does not yet stitch clips into the requested 1–3 minute film.
- User authentication, cloud project storage or cross-device sync.
- Billing, credit ledger, refunds or paid-plan enforcement.
- Moderation, abuse controls or a production support workflow.

Do not advertise any of these as available until they are implemented and tested.

## Release gates

### Gate 1 — AI text planning
- Select one provider and document supported model, region, pricing and data retention.
- Keep credentials server-side only; never use NEXT_PUBLIC_ for secrets.
- Add request timeout, bounded retries, output token limit and per-user rate limiting.
- Validate provider output against a strict schema; fall back safely on provider errors.
- Add tests for missing key, invalid provider output, timeout and provider error.
- Clearly label local-template fallback versus provider-generated content.

### Gate 2 — Media generation
- Select image, voice and video providers separately; do not assume one key enables all.
- Show estimated cost before a user starts a paid generation.
- Persist provider job IDs and support pending, failed, cancelled and completed states.
- Keep generated asset URLs private or signed where appropriate.
- Require consent for voice cloning or likeness use; reject impersonation without permission.
- Use licensed or user-owned media and document commercial-use rights.

### Gate 3 — Rendering
- Use a background worker; do not render long videos inside a short-lived web request.
- Pin FFmpeg version and validate all input media before processing.
- Enforce duration, resolution, file-size and concurrency limits.
- Generate a real MP4, verify it with ffprobe, then mark the job complete.
- Clean up temporary files and expire abandoned jobs.

### Gate 4 — Accounts and payments
- Add authentication before storing private customer projects.
- Enforce ownership checks on every project, asset and job endpoint.
- Use a transactional credit ledger; never trust client-submitted balances.
- Verify payment webhooks, signatures, idempotency and refund events.
- Add privacy policy, terms, deletion/export flow and support contact.

### Gate 5 — Production launch
- Run CI and a production smoke test on the exact release commit.
- Verify security headers, error handling, logs and alerting.
- Test mobile layouts and slow-network behavior.
- Publish honest feature limits, provider costs and supported export formats.
- Start with a small private beta before accepting broad paid traffic.

## Current release decision

**Not ready for paid production launch.** The storyboard planner can be demonstrated as a production-outline tool. Optional single-scene video generation is wired to Runway but requires provider credentials and paid credits. Full multi-scene rendering, accounts, storage and payments remain release blockers.
