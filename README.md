# FrameForge — AI Filmmaker Studio

A free-first Next.js workspace for turning a creative brief into a structured video production outline.

## Current milestone: 0.3.1

- Responsive creative brief form for format, duration, language, aspect ratio, visual tone and target audience.
- Server-side local-template planner at `POST /api/plan`.
- Structured scene breakdown with timings, shot directions and draft narration.
- UI presets for 30s–180s plans; the API safely accepts 15s–180s and creates 4 scenes for short plans, then 8, 9 or 12 scenes for longer plans.
- Save, reopen and delete up to 30 projects in browser local storage.
- Export a project as JSON, a production shotlist in Markdown and a timed subtitle draft in SRT format.
- Scene-level camera/lens direction, movement, image-prompt drafts, sound direction, audience guidance and narrator voice direction (character-match, female, male or neutral).
- Optional Runway Dev text-to-video adapter can generate and preview a 5-second clip for the selected scene; this requires a Runway API key and provider credits.
- Read-only `GET /api/status` reports configured integrations without returning secret values.
- `.env.example` documents optional server-side text and video provider settings; keep values blank until configured.
- Read-only `GET /api/status` reports configured integrations without returning secret values.
- `.env.example` documents optional server-side OpenAI/Gemini text-provider settings; keep values blank until a provider is selected.

## Important limitations

The current storyboard planner uses deterministic templates and is **not an AI model**. The optional video adapter generates one 5-second selected-scene clip only when Runway credentials and credits are available. It does not yet generate all scenes, synthesize narration, or assemble the requested 1–3 minute film into a final MP4. The narration is draft text only. Saved projects live in the current browser on the current device; they are not cloud-synced.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## API

`POST /api/plan`

Example request:

```json
{
  "prompt": "A cinematic product film for a family bakery launching chocolate cakes",
  "format": "Product Advertisement",
  "duration": "60 seconds",
  "language": "Hindi",
  "ratio": "9:16 Vertical",
  "tone": "Cinematic",
  "audience": "Customers",
  "voiceStyle": "Match Character"
}
```

The response includes project settings, scene objects and an explicit planner disclaimer.

`GET /api/status` reports integration readiness without returning key values. `POST /api/video` starts a 5-second Runway text-to-video task; `GET /api/video?id=...` checks its status. Configure `RUNWAYML_API_SECRET` server-side in Vercel to enable it. Runway usage is billed by the provider; do not enable it until you are comfortable with the cost. The adapter does not yet assemble multiple clips into a full MP4.

## Quality checks

```bash
npm run lint
npx tsc --noEmit
npm run build
npm test
```

GitHub Actions runs lint, type checking, the production build and API integration tests for pushes and pull requests to `main`. The API tests start the built production server and verify request validation, storyboard shape, duration/body-size limits and integration-status secret handling.

## Planned milestones

1. Optional real LLM script planning with server-side secrets and strict structured-output validation.
2. User accounts and cloud project persistence.
3. Image generation with consistent character references.
4. Video generation provider adapters with clear per-job cost estimates.
5. Text-to-speech, licensed music and subtitles.
6. Render worker using FFmpeg, job status, retries and downloadable MP4.
7. Usage ledger, quotas and billing.

## Security and integrity

- Provider API keys must stay server-side; never expose secrets through `NEXT_PUBLIC_*`.
- Validate and cap all user input on the server.
- Never claim a video is complete until a playable MP4 exists.
- Use licensed/original media and obtain voice/likeness consent.
- Require user review before publishing externally.
