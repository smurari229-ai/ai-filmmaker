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
- No provider API key, paid service or external AI call is required for this milestone.
- Read-only `GET /api/status` reports configured integrations without returning secret values.
- `.env.example` documents optional server-side OpenAI/Gemini text-provider settings; keep values blank until a provider is selected.

## Important limitations

The current planner uses deterministic templates and is **not an AI model**. It does not generate images, video, audio, subtitles as files, or a final MP4. The narration is draft text only. Saved projects live in the current browser on the current device; they are not cloud-synced.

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
  "tone": "Cinematic",\n  "audience": "Customers",\n  "voiceStyle": "Match Character"
}
```

The response includes project settings, scene objects and an explicit planner disclaimer.

`GET /api/status` reports whether an explicitly selected OpenAI or Gemini text provider has a server-side key configured. It never returns key values. Image, voice, video and rendering integrations remain unavailable until implemented.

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
