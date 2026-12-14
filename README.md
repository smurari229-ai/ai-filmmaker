# FrameForge — AI Filmmaker Studio

A Next.js starter for a prompt-to-video production SaaS.

## Current milestone
- Responsive video brief workspace.
- Local 8-scene storyboard preview with scene selection.
- Storyboard plan export as a text file.
- Hindi, Hinglish and English sample narration.
- Honest preview labeling: no real AI generation or MP4 rendering is connected yet.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy
Import this repository into Vercel as a Next.js project. No environment variables are needed for the current preview milestone.

## Planned next steps
1. Server-side LLM storyboard API with structured output validation.
2. Supabase Auth, Postgres and Storage.
3. Provider adapters for image/video generation and text-to-speech.
4. Render worker using FFmpeg, subtitles and audio mixing.
5. Usage ledger, transparent cost estimates and billing.

## Security and integrity
- Keep provider API keys server-side; never use NEXT_PUBLIC_ for secrets.
- Never claim a video is complete until a real MP4 exists.
- Use licensed/original media and obtain voice/likeness consent.
- Require user review before publishing externally.
