# Provider integration contract

FrameForge currently uses a deterministic local template planner. This document defines the minimum contract for adding real providers without pretending unavailable features work.

## Provider selection

Before implementation, choose providers based on:
- API availability to the deployment region.
- Commercial-use terms and generated-media ownership/licensing.
- Data retention and training policy.
- Cost per request, per image, per audio minute and per video second.
- Rate limits, queue semantics, cancellation and webhook support.

Do not silently select a provider or send customer prompts to a third party without disclosing that behavior.

## Server-only configuration

- Store API keys in Vercel encrypted environment variables.
- Never expose keys in client components, browser storage, logs, API responses or NEXT_PUBLIC_ variables.
- Select a provider with an explicit server-side setting.
- Validate configuration at request time and return a safe readiness state, never secret values.
- Keep .env.example limited to empty placeholders and descriptions.

## Job lifecycle

Media work should use a durable job record with states:
`queued -> running -> succeeded | failed | cancelled`

Each job should record:
- Owner ID and project ID.
- Provider and model identifier.
- Idempotency key and provider job ID.
- Requested output settings and estimated cost.
- Created, started and completed timestamps.
- Safe error code and retry count.
- Output asset metadata and verification result.

Never mark a job succeeded just because a provider accepted the request. Verify that the output exists, is readable and matches the requested media type.

## Cost and abuse controls

- Estimate and display cost before paid generation.
- Apply per-account quotas and server-side concurrency limits.
- Reject oversized prompts and unsupported output settings.
- Add request timeouts, bounded retries and idempotency.
- Do not retry non-idempotent paid operations blindly.
- Record actual provider charges in a server-controlled usage ledger.

## Completion criteria

A provider adapter is not complete until it has automated tests for success, malformed response, timeout, provider error, missing credentials, rate limiting, duplicate requests and output verification. A UI label or mock response is not evidence of a working integration.
