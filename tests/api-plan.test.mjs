import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";

let server;
let baseUrl;
let output = "";

async function freePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => probe.once("error", reject).listen(0, "127.0.0.1", resolve));
  const address = probe.address();
  if (!address || typeof address === "string") throw new Error("Could not allocate a test port");
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return address.port;
}

before(async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NODE_ENV: "production", AI_PROVIDER: "openai", OPENAI_API_KEY: "frameforge-test-secret-do-not-expose" },
    stdio: ["ignore", "pipe", "pipe"]
  });
  server.stdout.on("data", chunk => { output += chunk.toString(); });
  server.stderr.on("data", chunk => { output += chunk.toString(); });

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`Next.js server exited early:\n${output}`);
    try {
      const response = await fetch(baseUrl);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error(`Next.js server did not become ready:\n${output}`);
});

after(() => {
  if (server && server.exitCode === null) server.kill("SIGTERM");
});


test("reports integration readiness without exposing secrets", async () => {
  const response = await fetch(`${baseUrl}/api/status`);
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.planner.available, true);
  assert.equal(data.planner.usesExternalAI, false);
  assert.equal(data.integrations.text.selectedProvider, "openai");
  assert.equal(data.integrations.text.configured, true);
  assert.equal(data.integrations.text.ready, true);
  assert.equal(data.security.secretsExposed, false);
  assert.equal(data.integrations.images.ready, false);
  assert.equal(data.integrations.voice.ready, false);
  assert.equal(data.integrations.video.ready, false);
  assert.equal(data.integrations.rendering.ready, false);
  assert.equal(JSON.stringify(data).includes("OPENAI_API_KEY"), false);
  assert.equal(JSON.stringify(data).includes("GEMINI_API_KEY"), false);
  assert.equal(JSON.stringify(data).includes("frameforge-test-secret-do-not-expose"), false);
});

test("rejects malformed JSON", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "{"
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /valid JSON/i);
});

test("rejects non-object request bodies", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" }, body: "[]"
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /JSON object/i);
});

test("rejects a brief that is too short", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: "short" })
  });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /at least 8 characters/i);
});

test("creates a bounded storyboard with the requested language and format", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      prompt: "A cinematic launch film for a family bakery",
      format: "Product Advertisement",
      duration: "60 seconds",
      language: "Hinglish",
      ratio: "9:16 Vertical",
      tone: "Emotional"
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.project.language, "Hinglish");
  assert.equal(data.project.audience, "General Public");
  assert.equal(data.project.voiceStyle, "Match Character");
  assert.equal(data.project.format, "Product Advertisement");
  assert.equal(data.project.durationSeconds, 60);
  assert.equal(data.scenes.length, 8);
  assert.equal(data.planner.usesExternalAI, false);
  assert.match(data.disclaimer, /not AI-generated media/i);
  for (const scene of data.scenes) {
    assert.ok(scene.id);
    assert.ok(scene.durationSeconds > 0);
    assert.ok(scene.voice.length > 0);
    assert.ok(scene.imagePrompt.length > 0);
    assert.match(scene.voiceDirection, /character/i);
    assert.match(scene.audienceDirection, /general public/i);
  }
});

test("clamps unsupported durations to the safe maximum", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: "A story about a mountain rescue", duration: "999 seconds" })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.project.durationSeconds, 180);
  assert.equal(data.scenes.length, 12);
});

test("rejects oversized request bodies", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: "x".repeat(12_100) })
  });
  assert.equal(response.status, 413);
});


test("rejects oversized streamed bodies even without a content-length header", async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(JSON.stringify({ prompt: "x".repeat(12_100) })));
      controller.close();
    }
  });
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    duplex: "half"
  });
  assert.equal(response.status, 413);
});

test("uses safe defaults for unsupported options and malformed duration labels", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      prompt: "A short film about a small neighborhood bookstore",
      language: "Klingon",
      format: "Unsupported format",
      ratio: "4:3",
      tone: "Unsupported tone",
      duration: "about one minute"
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.project.language, "Hindi");
  assert.equal(data.project.format, "YouTube Short");
  assert.equal(data.project.ratio, "9:16 Vertical");
  assert.equal(data.project.tone, "Cinematic");
  assert.equal(data.project.durationSeconds, 60);
});

test("keeps scene durations contiguous and equal to the requested runtime", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      prompt: "A 15-second launch teaser for a new handmade chocolate bar",
      duration: "15 seconds",
      language: "English"
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.project.durationSeconds, 15);
  assert.equal(data.scenes.length, 4);
  assert.equal(data.scenes.reduce((total, scene) => total + scene.durationSeconds, 0), 15);
  assert.ok(data.scenes.every(scene => scene.durationSeconds > 0));
});


test("keeps scene timelines contiguous across every supported runtime", async () => {
  for (const seconds of [15, 30, 60, 90, 120, 180]) {
    const response = await fetch(`${baseUrl}/api/plan`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        prompt: `A ${seconds}-second story about a community art studio`,
        duration: `${seconds} seconds`,
        language: "English"
      })
    });
    assert.equal(response.status, 200, `runtime ${seconds}s should be accepted`);
    const data = await response.json();
    assert.equal(data.project.durationSeconds, seconds);
    const expectedScenes = seconds <= 30 ? 4 : seconds <= 60 ? 8 : seconds <= 90 ? 9 : 12;
    assert.equal(data.scenes.length, expectedScenes);
    assert.equal(data.scenes.reduce((sum, scene) => sum + scene.durationSeconds, 0), seconds);
    assert.ok(data.scenes.every(scene => scene.durationSeconds > 0));
    let timelineCursor = 0;
    for (const scene of data.scenes) {
      const [startLabel, endLabel] = scene.time.split("–");
      const toSeconds = (label) => label.split(":").reduce((total, part) => total * 60 + Number(part), 0);
      const start = toSeconds(startLabel);
      const end = toSeconds(endLabel);
      assert.equal(start, timelineCursor, "scenes must not contain gaps or overlaps");
      assert.equal(end - start, scene.durationSeconds, "scene labels must match their duration");
      timelineCursor = end;
    }
    assert.equal(timelineCursor, seconds);
  }
});


test("accepts audience and explicit narrator voice direction", async () => {
  const response = await fetch(`${baseUrl}/api/plan`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({
      prompt: "A student-focused learning app launch film",
      duration: "90 seconds",
      audience: "Students",
      voiceStyle: "Female",
      language: "Hinglish"
    })
  });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.project.audience, "Students");
  assert.equal(data.project.voiceStyle, "Female");
  assert.equal(data.scenes.length, 9);
  assert.ok(data.scenes.every(scene => /female voice/i.test(scene.voiceDirection)));
  assert.ok(data.scenes.every(scene => /students/i.test(scene.audienceDirection)));
});


test("video generation clearly reports missing provider credentials", async () => {
  const response = await fetch(`${baseUrl}/api/video`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ prompt: "A cinematic sunrise over a quiet mountain valley", ratio: "16:9 Horizontal" })
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /RUNWAYML_API_SECRET/i);
});

test("video task status rejects malformed task identifiers", async () => {
  const response = await fetch(`${baseUrl}/api/video?id=bad`);
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /task ID/i);
});
