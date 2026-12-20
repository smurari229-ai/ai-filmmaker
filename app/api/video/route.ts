export const runtime = "nodejs";

const RUNWAY_API = "https://api.dev.runwayml.com/v1";
const MODEL = process.env.RUNWAY_VIDEO_MODEL?.trim() || "seedance2_5_flash";

function runwayHeaders() {
  return {
    Authorization: `Bearer ${process.env.RUNWAYML_API_SECRET}`,
    "Content-Type": "application/json",
    "X-Runway-Version": "2024-11-06"
  };
}

function safeTask(task: Record<string, unknown>) {
  const output = Array.isArray(task.output)
    ? task.output.filter((item): item is string => typeof item === "string" && item.startsWith("https://"))
    : [];
  return {
    id: typeof task.id === "string" ? task.id : null,
    status: typeof task.status === "string" ? task.status : "UNKNOWN",
    output,
    failure: typeof task.failure === "string" ? task.failure.slice(0, 500) : null
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.RUNWAYML_API_SECRET?.trim();
  if (process.env.ENABLE_PAID_VIDEO_API !== "true" || !apiKey) {
    return Response.json({
      error: "Paid video generation is disabled in ₹0 mode. No provider request was sent."
    }, { status: 503 });
  }

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 12_000) return Response.json({ error: "Video request is too large." }, { status: 413 });
  let body: unknown;
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 12_000) return Response.json({ error: "Video request is too large." }, { status: 413 });
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Please send valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Request body must be a JSON object." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const prompt = typeof input.prompt === "string" ? input.prompt.trim().slice(0, 1000) : "";
  const ratioInput = input.ratio;
  const ratio = ratioInput === "16:9 Horizontal" ? "1280:720"
    : ratioInput === "1:1 Square" ? "960:960" : "720:1280";
  if (prompt.length < 8) {
    return Response.json({ error: "Video prompt must contain at least 8 characters." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${RUNWAY_API}/text_to_video`, {
      method: "POST",
      headers: runwayHeaders(),
      body: JSON.stringify({
        model: MODEL,
        promptText: prompt,
        ratio,
        duration: 5,
        outputFormat: "mp4",
        audio: true
      }),
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) {
      return Response.json({
        error: response.status === 401 || response.status === 403
          ? "Runway rejected the API key or account permissions. Check RUNWAYML_API_SECRET."
          : typeof data.error === "string" ? data.error.slice(0, 500) : "The video provider could not start this generation."
      }, { status: response.status === 429 ? 429 : 502 });
    }
    if (typeof data.id !== "string") {
      return Response.json({ error: "The video provider returned no task ID." }, { status: 502 });
    }
    return Response.json({ task: { id: data.id, status: "PENDING" }, model: MODEL, clipDurationSeconds: 5 }, { status: 202 });
  } catch (error) {
    return Response.json({
      error: error instanceof Error && error.name === "AbortError"
        ? "The video provider took too long to respond. Please try again."
        : "Could not reach the video provider."
    }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const taskId = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(taskId)) {
    return Response.json({ error: "A valid video task ID is required." }, { status: 400 });
  }
  const apiKey = process.env.RUNWAYML_API_SECRET?.trim();
  if (process.env.ENABLE_PAID_VIDEO_API !== "true" || !apiKey) {
    return Response.json({ error: "Paid video generation is disabled in ₹0 mode." }, { status: 503 });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(`${RUNWAY_API}/tasks/${encodeURIComponent(taskId)}`, {
      headers: runwayHeaders(),
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) {
      return Response.json({ error: response.status === 404 ? "Video task was not found." : "Could not check video task status." }, { status: response.status === 404 ? 404 : 502 });
    }
    return Response.json({ task: safeTask(data) });
  } catch (error) {
    return Response.json({ error: error instanceof Error && error.name === "AbortError" ? "Status check timed out." : "Could not reach the video provider." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}
