"use client";

import { useEffect, useMemo, useState } from "react";
import { Aperture, Clapperboard, Download, Film, Image as ImageIcon, Mic2, Play, Save, Sparkles, Trash2, WandSparkles } from "lucide-react";

type Scene = {
  id: string;
  title: string;
  time: string;
  durationSeconds: number;
  visual: string;
  voice: string;
  mood: string;
  shot: string;
  camera: string;
  movement: string;
  audio: string;
  imagePrompt: string;
  voiceDirection?: string;
  audienceDirection?: string;
};
type IntegrationStatus = {
  planner: { available: boolean; usesExternalAI: boolean };
  integrations: {
    text: { selectedProvider: string | null; configured: boolean; ready: boolean };
    images: { configured: boolean; ready: boolean };
    voice: { configured: boolean; ready: boolean };
    video: { configured: boolean; ready: boolean };
    rendering: { configured: boolean; ready: boolean };
  };
};
type Project = {
  id: string;
  name: string;
  createdAt: string;
  prompt: string;
  format: string;
  duration: string;
  language: string;
  ratio: string;
  tone: string;
  audience?: string;
  voiceStyle?: string;
  scenes: Scene[];
};
const STORAGE_KEY = "frameforge.projects.v1";

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser time to start the download before releasing the object URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [format, setFormat] = useState("YouTube Short");
  const [duration, setDuration] = useState("60 seconds");
  const [language, setLanguage] = useState("Hindi");
  const [ratio, setRatio] = useState("9:16 Vertical");
  const [tone, setTone] = useState("Cinematic");
  const [audience, setAudience] = useState("General Public");
  const [voiceStyle, setVoiceStyle] = useState("Match Character");
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [active, setActive] = useState(0);
  const [projects, setProjects] = useState<Project[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [currentProjectId, setCurrentProjectId] = useState("");
  const [integrationStatus, setIntegrationStatus] = useState<IntegrationStatus | null>(null);
  const [statusUnavailable, setStatusUnavailable] = useState(false);
  const [videoTaskId, setVideoTaskId] = useState("");
  const [videoStatus, setVideoStatus] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoSceneId, setVideoSceneId] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Saved project data is not a list.");
      const validProjects = parsed.filter((item): item is Project => {
        if (!item || typeof item !== "object") return false;
        const project = item as Partial<Project>;
        return typeof project.id === "string"
          && typeof project.name === "string"
          && typeof project.createdAt === "string"
          && typeof project.prompt === "string"
          && typeof project.format === "string"
          && typeof project.duration === "string"
          && typeof project.language === "string"
          && typeof project.ratio === "string"
          && typeof project.tone === "string"
          && Array.isArray(project.scenes)
          && project.scenes.every((scene) => scene && typeof scene.id === "string"
            && typeof scene.title === "string"
            && typeof scene.time === "string"
            && typeof scene.durationSeconds === "number"
            && typeof scene.voice === "string");
      }).slice(0, 30);
      setProjects(validProjects);
      if (validProjects.length !== parsed.length) {
        setMessage("Some invalid saved entries were skipped. Your valid projects are still available.");
      }
    } catch {
      setError("Saved projects could not be read safely. Create a new project or export plans regularly.");
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/status", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Status request failed");
        return await response.json() as IntegrationStatus;
      })
      .then((status) => setIntegrationStatus(status))
      .catch(() => { if (!controller.signal.aborted) setStatusUnavailable(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!videoTaskId || videoUrl) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      try {
        const response = await fetch(`/api/video?id=${encodeURIComponent(videoTaskId)}`, { cache: "no-store" });
        const data = await response.json() as { task?: { status?: string; output?: string[]; failure?: string | null }; error?: string };
        if (cancelled) return;
        if (!response.ok || !data.task) {
          setVideoStatus(data.error || "Could not check video status. You can retry manually.");
          return;
        }
        const status = data.task.status || "UNKNOWN";
        if (status === "SUCCEEDED" && data.task.output?.[0]) {
          setVideoUrl(data.task.output[0]);
          setVideoStatus("Your 5-second video clip is ready.");
          return;
        }
        if (status === "FAILED" || status === "CANCELED") {
          setVideoStatus(data.task.failure || `Video generation ${status.toLowerCase()}.`);
          return;
        }
        setVideoStatus(`Video rendering: ${status}. Checking again automatically…`);
        timer = setTimeout(poll, 5000);
      } catch {
        if (!cancelled) {
          setVideoStatus("Connection interrupted. Retrying video status…");
          timer = setTimeout(poll, 10000);
        }
      }
    };
    timer = setTimeout(poll, 5000);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [videoTaskId, videoUrl]);

  const activeScene = scenes[active];
  const projectName = useMemo(() => prompt.trim().split(/[.!?\n]/)[0]?.slice(0, 48) || "Untitled film", [prompt]);

  const generatePlan = async () => {
    if (prompt.trim().length < 8) {
      setError("Please describe your video in at least 8 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, format, duration, language, ratio, tone, audience, voiceStyle })
      });
      const data = await response.json() as { scenes?: Scene[]; error?: string };
      if (!response.ok || !data.scenes) throw new Error(data.error || "Could not create the production plan.");
      setScenes(data.scenes);
      setActive(0);
      setCurrentProjectId("");
      setMessage(`Production outline created: ${data.scenes.length} scenes. This is a local template plan, not AI-generated media.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const generateSceneVideo = async () => {
    if (!activeScene) return;
    if (!integrationStatus?.integrations.video.ready) {
      setError("Real video generation is not connected. Add RUNWAYML_API_SECRET to the Vercel project first; no provider key is currently configured.");
      return;
    }
    setVideoBusy(true);
    setVideoUrl("");
    setVideoTaskId("");
    setVideoSceneId(activeScene.id);
    setVideoStatus("Starting 5-second clip generation…");
    setError("");
    try {
      const response = await fetch("/api/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: `${activeScene.imagePrompt} Motion: ${activeScene.movement}. Camera: ${activeScene.camera}. ${activeScene.visual}`, ratio }) });
      const data = await response.json() as { task?: { id?: string; status?: string }; error?: string };
      if (!response.ok || !data.task?.id) throw new Error(data.error || "Could not start video generation.");
      setVideoTaskId(data.task.id);
      setVideoStatus("Generation started. Check status in a moment; provider rendering can take several minutes.");
    } catch (err) {
      setVideoStatus("");
      setError(err instanceof Error ? err.message : "Video generation failed to start.");
    } finally {
      setVideoBusy(false);
    }
  };

  const checkVideoStatus = async () => {
    if (!videoTaskId) return;
    setVideoBusy(true);
    try {
      const response = await fetch(`/api/video?id=${encodeURIComponent(videoTaskId)}`, { cache: "no-store" });
      const data = await response.json() as { task?: { status?: string; output?: string[]; failure?: string | null }; error?: string };
      if (!response.ok || !data.task) throw new Error(data.error || "Could not check video status.");
      const status = data.task.status || "UNKNOWN";
      setVideoStatus(`Video status: ${status}`);
      if (status === "SUCCEEDED" && data.task.output?.[0]) {
        setVideoUrl(data.task.output[0]);
        setVideoStatus("Your 5-second video clip is ready.");
      } else if (status === "FAILED" || status === "CANCELED") {
        setVideoStatus(data.task.failure || `Video generation ${status.toLowerCase()}.`);
      }
    } catch (err) {
      setVideoStatus(err instanceof Error ? err.message : "Could not check video status.");
    } finally {
      setVideoBusy(false);
    }
  };

  const saveProject = () => {
    if (!scenes.length) {
      setError("Create a storyboard before saving a project.");
      return;
    }
    const project: Project = {
      id: currentProjectId || (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())),
      name: projectName,
      createdAt: new Date().toISOString(),
      prompt, format, duration, language, ratio, tone, audience, voiceStyle, scenes
    };
    const next = [project, ...projects.filter((item) => item.id !== project.id)].slice(0, 30);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setProjects(next);
      setCurrentProjectId(project.id);
      setMessage("Project saved in this browser on this device.");
      setError("");
    } catch {
      setError("Browser storage is full. Export your plan before removing older projects.");
    }
  };

  const openProject = (project: Project) => {
    setPrompt(project.prompt);
    setFormat(project.format);
    setDuration(project.duration);
    setLanguage(project.language);
    setRatio(project.ratio);
    setTone(project.tone);
    setAudience(project.audience || "General Public");
    setVoiceStyle(project.voiceStyle || "Match Character");
    setScenes(project.scenes);
    setCurrentProjectId(project.id);
    setActive(0);
    setError("");
    setMessage(`Opened “${project.name}”.`);
  };

  const deleteProject = (id: string) => {
    const next = projects.filter((project) => project.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setProjects(next);
      if (currentProjectId === id) setCurrentProjectId("");
      setMessage("Project removed from this browser.");
    } catch {
      setError("Could not update browser storage.");
    }
  };

  const exportShotlist = () => {
    if (!scenes.length) return;
    const lines = [`# ${projectName}`, "", `**Format:** ${format} | **Duration:** ${duration} | **Language:** ${language} | **Ratio:** ${ratio} | **Tone:** ${tone} | **Audience:** ${audience} | **Voice:** ${voiceStyle}`, "", "## Creative brief", prompt, "", "## Scene-by-scene production plan", ...scenes.flatMap((scene, index) => [`### Scene ${index + 1}: ${scene.title} (${scene.time})`, `- Shot: ${scene.shot}`, `- Camera: ${scene.camera}`, `- Movement: ${scene.movement}`, `- Visual direction: ${scene.visual}`, `- Image prompt draft: ${scene.imagePrompt}`, `- Voiceover draft: ${scene.voice}`, `- Voice direction: ${scene.voiceDirection || voiceStyle}`, `- Audience direction: ${scene.audienceDirection || audience}`, `- Sound direction: ${scene.audio}`, ""]), "## Production note", "This is a locally generated planning document. It contains no generated images, recorded audio, licensed music or rendered video."];
    downloadTextFile("frameforge-shotlist.md", lines.join("\n"), "text/markdown;charset=utf-8");
  };

  const exportSubtitles = () => {
    if (!scenes.length) return;
    const stamp = (seconds: number) => {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const wholeSeconds = seconds % 60;
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(wholeSeconds).padStart(2, "0")},000`;
    };
    let cursor = 0;
    const entries = scenes.map((scene, index) => {
      const start = cursor;
      cursor += scene.durationSeconds;
      return `${index + 1}\n${stamp(start)} --> ${stamp(cursor)}\n${scene.voice}\n`;
    });
    downloadTextFile("frameforge-subtitle-draft.srt", entries.join("\n"), "text/plain;charset=utf-8");
  };

  const exportPlan = () => {
    if (!scenes.length) return;
    const payload = {
      app: "FrameForge",
      version: "0.3.0",
      exportedAt: new Date().toISOString(),
      project: { prompt, format, duration, language, ratio, tone, audience, voiceStyle },
      scenes,
      note: "Local production outline only. No AI-generated media or rendered MP4 is included."
    };
    downloadTextFile("frameforge-project.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  };

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brandIcon"><Aperture size={22}/></span><span><b>FRAMEFORGE</b><small>AI FILMMAKER STUDIO</small></span></div>
      <p className="navLabel">WORKSPACE</p>
      <div className="nav active"><Clapperboard size={17}/> Video Studio</div>
      <div className="nav"><Film size={17}/> My Projects <span className="navCount">{projects.length}</span></div>
      <div className="nav"><ImageIcon size={17}/> Assets Library</div>
      <div className="nav"><Mic2 size={17}/> Voice Library</div>
      <div className="sideBottom"><div className="plan"><b><Sparkles size={14}/> Creator workspace</b><p>Plan, save and export your video production briefs.</p><small>Free local workspace</small></div><div className="user"><span>M</span><div><b>My Workspace</b><small>Browser storage</small></div></div></div>
    </aside>
    <section className="main">
      <header className="topbar">Workspace <span>/</span> <b>Video Studio</b><label>● STORYBOARD MVP · VIDEO KEY REQUIRED</label></header>
      <div className="content">
        <div className="heading"><div><small>✦ YOUR CREATIVE WORKSPACE</small><h1>Turn ideas into <em>cinema.</em></h1><p>Build a structured production plan, save it and export it.</p></div><span className="tag">FRAMEFORGE　·　MVP 0.3</span></div>
        <div className="grid">
          <section className="panel">
            <div className="panelHead"><h2><i>01</i> Describe your video</h2><small>CREATIVE BRIEF</small></div>
            <label htmlFor="brief">WHAT DO YOU WANT TO CREATE?</label>
            <textarea id="brief" maxLength={1000} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Example: A 45-second cinematic ad for a family bakery introducing fresh chocolate cakes..."/>
            <div className="count">{prompt.length} / 1000</div>
            <div className="fields">
              <div><label htmlFor="format">VIDEO TYPE</label><select id="format" value={format} onChange={(e) => setFormat(e.target.value)}><option>YouTube Short</option><option>YouTube Video</option><option>Product Advertisement</option><option>Brand Film</option><option>Explainer Video</option><option>Documentary</option></select></div>
              <div><label htmlFor="duration">DURATION</label><select id="duration" value={duration} onChange={(e) => setDuration(e.target.value)}><option>30 seconds</option><option>60 seconds</option><option>90 seconds</option><option>120 seconds</option><option>180 seconds</option></select></div>
              <div><label htmlFor="language">LANGUAGE</label><select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}><option>Hindi</option><option>Hinglish</option><option>English</option></select></div>
              <div><label htmlFor="ratio">ASPECT RATIO</label><select id="ratio" value={ratio} onChange={(e) => setRatio(e.target.value)}><option>9:16 Vertical</option><option>16:9 Horizontal</option><option>1:1 Square</option></select></div>
              <div><label htmlFor="audience">TARGET AUDIENCE</label><select id="audience" value={audience} onChange={(e) => setAudience(e.target.value)}><option>General Public</option><option>Students</option><option>Customers</option></select></div><div><label htmlFor="voiceStyle">VOICE DIRECTION</label><select id="voiceStyle" value={voiceStyle} onChange={(e) => setVoiceStyle(e.target.value)}><option>Match Character</option><option>Female</option><option>Male</option><option>Neutral</option></select></div><div className="wide"><label htmlFor="tone">VISUAL TONE</label><select id="tone" value={tone} onChange={(e) => setTone(e.target.value)}><option>Cinematic</option><option>Emotional</option><option>Energetic</option><option>Minimal</option><option>Documentary</option><option>Luxury</option><option>Playful</option></select></div>
            </div>
            <button className="primary" onClick={generatePlan} disabled={busy}><WandSparkles size={17}/>{busy ? "Building your plan..." : "Build production plan"}<span>→</span></button>
            <p className="note">This button creates a storyboard using local templates only. It does not create images, voice or a finished video.</p>
            {error && <p className="statusError" role="alert">{error}</p>}
            {message && <p className="statusMessage" role="status">{message}</p>}
          </section>
          <section className="panel">
            <div className="panelHead"><h2><i>02</i> Production preview</h2><small className="green">● PLAN STATUS</small></div>
            <div className="screen"><div className="screenGrid"/><div className="screenCenter"><span><Play size={22} fill="currentColor"/></span><b>{videoUrl ? "VIDEO CLIP READY" : scenes.length ? "STORYBOARD READY" : "YOUR STORY STARTS HERE"}</b><small>{videoUrl ? "A real generated 5-second clip is available below" : scenes.length ? `${scenes.length} scenes · Storyboard only` : "Describe an idea to get started"}</small></div><small className="corner">{videoUrl ? "GENERATED CLIP" : "NO FULL VIDEO YET"}</small></div>
            <div className="videoGeneration"><b>REAL VIDEO GENERATION</b><p>{integrationStatus?.integrations.video.ready ? "Runway is configured. Generate one 5-second clip for the selected scene. Each request may consume paid credits." : "Not connected: no Runway API key is configured in this Vercel project. The storyboard below is a planning demo, not a rendered video."}</p><button className="primary" onClick={generateSceneVideo} disabled={!activeScene || videoBusy || !integrationStatus?.integrations.video.ready}>{videoBusy ? "Please wait…" : "Generate selected scene · 5 sec"}</button>{videoTaskId && <button className="secondary" onClick={checkVideoStatus} disabled={videoBusy}>Check generation status</button>}{videoStatus && <p role="status">{videoStatus}</p>}{videoUrl && <><video controls playsInline src={videoUrl} className="generatedVideo">Your browser does not support video playback.</video><a href={videoUrl} target="_blank" rel="noreferrer">Open generated clip</a></>}</div><div className="meta"><div><small>FORMAT</small><b>{ratio}</b></div><div><small>LANGUAGE</small><b>{language}</b></div><div><small>RUNTIME</small><b>{duration}</b></div></div>
            <div className="actionRow"><button className="secondary" onClick={saveProject} disabled={!scenes.length}><Save size={15}/> Save project</button><button className="secondary" onClick={exportPlan} disabled={!scenes.length}><Download size={15}/> Export JSON</button><button className="secondary" onClick={exportShotlist} disabled={!scenes.length}><Download size={15}/> Shotlist MD</button><button className="secondary" onClick={exportSubtitles} disabled={!scenes.length}><Download size={15}/> Subtitle SRT</button></div>
          </section>
        </div>

        {scenes.length > 0 && <section className="story">
          <div className="storyHead"><div><small>✦ PRODUCTION BLUEPRINT</small><h2>Scene breakdown <span>{scenes.length} scenes</span></h2></div><button onClick={exportPlan}><Download size={15}/> Export plan</button></div>
          <div className="storyGrid">
            <div className="sceneList">{scenes.map((scene, index) => <button key={scene.id} className={active === index ? "selected" : ""} onClick={() => setActive(index)}><span className="sceneNo">{String(index + 1).padStart(2, "0")}</span><span><b>{scene.title}</b><small>{scene.time}</small></span><span>›</span></button>)}</div>
            {activeScene && <div className="sceneDetail"><div className="art"><small>SCENE {String(active + 1).padStart(2, "0")} · {activeScene.shot}</small><strong>{activeScene.title.toUpperCase()}</strong><span>{activeScene.time} · {activeScene.durationSeconds}s</span></div><div className="detailText"><small>SHOT DIRECTION</small><h3>{activeScene.title}</h3><p>{activeScene.visual}</p><div className="voice"><b>◖ SAMPLE VOICEOVER · {language}</b><p>“{activeScene.voice}”</p><small>MOOD: {activeScene.mood} · Draft narration, not audio</small><small>{activeScene.voiceDirection || "Voice direction: match the character."} {activeScene.audienceDirection || ""}</small></div><div className="productionNotes"><b>CAMERA & MOVEMENT</b><p>{activeScene.camera} · {activeScene.movement}</p><b>IMAGE PROMPT DRAFT</b><p>{activeScene.imagePrompt}</p><b>SOUND DIRECTION</b><p>{activeScene.audio}</p></div></div></div>}
          </div>
        </section>}

        <section className="projectsSection">
          <div className="storyHead"><div><small>✦ YOUR WORK</small><h2>Saved projects <span>{projects.length} / 30</span></h2></div></div>
          {projects.length === 0 ? <p className="emptyState">No saved projects yet. Build a plan and tap “Save project”. Projects stay in this browser on this device.</p> : <div className="projectList">{projects.map((project) => <div className="projectItem" key={project.id}><button className="projectOpen" onClick={() => openProject(project)}><b>{project.name}</b><small>{project.format} · {project.duration} · {new Date(project.createdAt).toLocaleDateString()}</small></button><button className="iconButton" aria-label={`Delete ${project.name}`} onClick={() => deleteProject(project.id)}><Trash2 size={16}/></button></div>)}</div>}
        </section>

        <div className="pipeline"><small>LIVE INTEGRATION STATUS</small><div><span>✦ <b>Brief & storyboard</b><em>{integrationStatus?.planner.available ? "Available · local templates" : statusUnavailable ? "Status unavailable" : "Checking…"}</em></span><span>▧ <b>Scene images</b><em>{integrationStatus?.integrations.images.ready ? "Connected" : "Not connected"}</em></span><span>♫ <b>Voice & sound</b><em>{integrationStatus?.integrations.voice.ready ? "Connected" : "Not connected"}</em></span><span>▣ <b>Final MP4 render</b><em>{integrationStatus?.integrations.rendering.ready ? "Connected" : "Not connected"}</em></span></div><p className="note">{integrationStatus?.integrations.text.ready ? `Text provider configured: ${integrationStatus.integrations.text.selectedProvider}.` : "AI script generation is not configured; storyboard text uses local templates."} Video: {integrationStatus?.integrations.video.ready ? "Runway key detected." : "Runway key missing."} Image generation, voice synthesis and final multi-scene MP4 rendering are not connected.</p></div>
        <footer>FRAMEFORGE STUDIO <span>Built for stories worth watching.</span><span>MVP 0.3.0 · Honest preview</span></footer>
      </div>
    </section>
  </main>;
}
