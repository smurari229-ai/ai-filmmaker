"use client";

import { useRef, useState } from "react";

type RenderScene = {
  id: string;
  title: string;
  time: string;
  durationSeconds: number;
  voice: string;
  visual: string;
};

type Props = {
  scenes: RenderScene[];
  ratio: string;
};

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export default function FreeVideoRenderer({ scenes, ratio }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  const renderVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || scenes.length === 0 || rendering) return;
    if (typeof MediaRecorder === "undefined" || !canvas.captureStream) {
      setMessage("This browser cannot record canvas video. Try the latest Chrome browser.");
      return;
    }
    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
      .find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      setMessage("WebM recording is not supported by this browser.");
      return;
    }

    const portrait = ratio === "9:16 Vertical";
    canvas.width = portrait ? 720 : ratio === "1:1 Square" ? 900 : 1280;
    canvas.height = portrait ? 1280 : ratio === "1:1 Square" ? 900 : 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setMessage("Could not start the video renderer.");
      return;
    }

    const totalSeconds = scenes.reduce((sum, scene) => sum + Math.max(1, scene.durationSeconds || 1), 0);
    const stream = canvas.captureStream(30);
    const chunks: BlobPart[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_000_000 });
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      setMessage("This browser could not create a video recording.");
      return;
    }

    setRendering(true);
    setProgress(0);
    setMessage("Rendering locally in your browser. Keep this tab open until export finishes.");
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onerror = () => {
      setRendering(false);
      setMessage("The browser stopped the recording unexpectedly. Please try again.");
      stream.getTracks().forEach((track) => track.stop());
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) {
        setMessage("The browser returned an empty video. Please try again.");
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "frameforge-free-motion-video.webm";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        setMessage(`Video exported (${(blob.size / 1024 / 1024).toFixed(1)} MB). This is silent motion-graphics video, not AI footage.`);
      }
      setRendering(false);
      setProgress(100);
    };

    const drawFrame = (sceneIndex: number, elapsed: number, sceneProgress: number, overall: number) => {
      const scene = scenes[sceneIndex];
      const w = canvas.width;
      const h = canvas.height;
      const drift = Math.sin(elapsed * 0.0012) * 34;
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, "#101b2c");
      gradient.addColorStop(0.55, "#172b36");
      gradient.addColorStop(1, "#080d16");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);

      ctx.globalAlpha = 0.18;
      ctx.fillStyle = "#a8e6c1";
      ctx.beginPath();
      ctx.arc(w * 0.78 + drift, h * 0.24, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5b8fc7";
      ctx.beginPath();
      ctx.arc(w * 0.12 - drift * 0.4, h * 0.76, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      const pad = w * 0.09;
      ctx.fillStyle = "#bfe79b";
      ctx.font = `600 ${Math.max(15, w * 0.018)}px Arial`;
      ctx.fillText("FRAMEFORGE  /  FREE MOTION FILM", pad, h * 0.12);
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.font = `${Math.max(14, w * 0.016)}px Arial`;
      ctx.fillText(`SCENE ${String(sceneIndex + 1).padStart(2, "0")}  •  ${scene.time}`, pad, h * 0.18);

      const titleSize = Math.max(34, Math.min(w * 0.075, h * 0.075));
      ctx.fillStyle = "#ffffff";
      ctx.font = `700 ${titleSize}px Arial`;
      const titleLines = wrapText(ctx, scene.title.toUpperCase(), w - pad * 2).slice(0, 3);
      titleLines.forEach((line, i) => ctx.fillText(line, pad, h * 0.42 + i * titleSize * 1.2));

      ctx.fillStyle = "rgba(255,255,255,.82)";
      ctx.font = `${Math.max(20, w * 0.027)}px Arial`;
      const narrationLines = wrapText(ctx, scene.voice, w - pad * 2).slice(0, 4);
      narrationLines.forEach((line, i) => ctx.fillText(line, pad, h * 0.66 + i * Math.max(30, w * 0.04)));

      ctx.fillStyle = "rgba(255,255,255,.16)";
      ctx.fillRect(pad, h * 0.88, w - pad * 2, 7);
      ctx.fillStyle = "#bfe79b";
      ctx.fillRect(pad, h * 0.88, (w - pad * 2) * overall, 7);
      ctx.fillStyle = "rgba(255,255,255,.55)";
      ctx.font = `${Math.max(13, w * 0.014)}px Arial`;
      ctx.fillText("STORYBOARD-BASED MOTION GRAPHICS  •  NO AI FOOTAGE OR AUDIO", pad, h * 0.93);
      ctx.globalAlpha = 0.22 + sceneProgress * 0.08;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(pad * 0.55, pad * 0.55, w - pad * 1.1, h - pad * 1.1);
      ctx.globalAlpha = 1;
    };

    recorder.start(1000);
    const startTime = performance.now();
    let sceneStart = 0;
    let sceneIndex = 0;
    let lastSceneIndex = -1;
    let lastProgress = -1;

    await new Promise<void>((resolve) => {
      const frame = (now: number) => {
        const elapsed = Math.min(totalSeconds * 1000, now - startTime);
        while (sceneIndex < scenes.length - 1 && elapsed >= (sceneStart + Math.max(1, scenes[sceneIndex].durationSeconds) * 1000)) {
          sceneStart += Math.max(1, scenes[sceneIndex].durationSeconds) * 1000;
          sceneIndex += 1;
        }
        const sceneDuration = Math.max(1, scenes[sceneIndex].durationSeconds) * 1000;
        const sceneProgress = Math.min(1, Math.max(0, (elapsed - sceneStart) / sceneDuration));
        const overall = elapsed / (totalSeconds * 1000);
        drawFrame(sceneIndex, elapsed, sceneProgress, overall);
        const nextProgress = Math.min(99, Math.floor(overall * 100));
        if (nextProgress !== lastProgress) {
          lastProgress = nextProgress;
          setProgress(nextProgress);
        }
        if (elapsed >= totalSeconds * 1000) {
          if (lastSceneIndex !== sceneIndex) drawFrame(sceneIndex, elapsed, 1, 1);
          window.setTimeout(() => {
            if (recorder.state !== "inactive") recorder.stop();
            resolve();
          }, 250);
          return;
        }
        lastSceneIndex = sceneIndex;
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  };

  return (
    <section className="panel freeRenderer">
      <div className="panelHead">
        <h2><i>03</i> Free video export</h2>
        <small className="green">● ON-DEVICE RENDER</small>
      </div>
      <p className="note">Render your scenes into a downloadable WebM motion-graphics video using this browser only. It uses scene titles and narration text over animated backgrounds. It is silent and does not create AI footage.</p>
      <canvas ref={canvasRef} className="renderCanvas" aria-label="Video render preview canvas" />
      <button className="primary" onClick={renderVideo} disabled={rendering || scenes.length === 0}>
        {rendering ? `Rendering… ${progress}%` : "Render & download free video"}
      </button>
      {rendering && <div className="renderProgress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div>}
      {message && <p className="statusMessage" role="status">{message}</p>}
      <small className="note">Export format: WebM. Rendering takes approximately the full video duration; keep this tab open. MP4 conversion, voice audio and generated footage are not included.</small>
    </section>
  );
}
