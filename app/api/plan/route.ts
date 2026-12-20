import { NextResponse } from "next/server";

type PlanInput = {
  prompt: string;
  format: string;
  duration: string;
  language: "Hindi" | "Hinglish" | "English";
  ratio: string;
  tone: string;
  audience: string;
  voiceStyle: string;
};

const allowedFormats = ["YouTube Short", "YouTube Video", "Product Advertisement", "Brand Film", "Explainer Video", "Documentary"];
const allowedRatios = ["9:16 Vertical", "16:9 Horizontal", "1:1 Square"];
const allowedTones = ["Cinematic", "Emotional", "Energetic", "Minimal", "Documentary", "Luxury", "Playful"];
const allowedAudiences = ["Students", "Customers", "General Public"];
const allowedVoiceStyles = ["Match Character", "Female", "Male", "Neutral"];
const pick = (value: unknown, allowed: string[], fallback: string) => typeof value === "string" && allowed.includes(value) ? value : fallback;

const copy = {
  Hindi: {
    hook: "एक मजबूत शुरुआती दृश्य दर्शक का ध्यान खींचता है।",
    context: "समस्या या दुनिया को साफ़ तरीके से स्थापित करें।",
    tension: "चुनौती को एक मानवीय और यादगार पल में दिखाएँ।",
    shift: "एक नया संकेत कहानी की दिशा बदलता है।",
    solution: "समाधान या मुख्य विचार को स्पष्ट रूप से सामने लाएँ।",
    detail: "करीबी शॉट्स में ज़रूरी खूबियाँ और अनुभव दिखाएँ।",
    result: "नतीजे से बदलाव को समझाएँ।",
    cta: "एक साफ़ और यादगार अगले कदम के साथ समाप्त करें।",
    voice: ["रुकिए, यह कहानी एक नए विचार से शुरू होती है।","हर दिन एक चुनौती सामने आती है।","लेकिन सही रास्ता मिल जाए, तो बदलाव संभव है।","अब एक नया नज़रिया सामने आता है।","मिलिए उस समाधान से, जो काम को आसान बनाता है।","हर छोटी बात मिलकर बड़ा अनुभव बनाती है।","नतीजा साफ़ है — बेहतर तरीका, बेहतर अनुभव।","आज ही अगला कदम उठाइए।"]
  },
  Hinglish: {
    hook: "Strong opening visual se viewer ka attention capture karein.",
    context: "Problem aur setting ko clearly establish karein.",
    tension: "Challenge ko ek relatable human moment mein dikhayein.",
    shift: "Ek visual shift story ko nayi direction deta hai.",
    solution: "Main idea ya solution ko clearly reveal karein.",
    detail: "Close-up shots mein important details dikhayein.",
    result: "Result se transformation ko prove karein.",
    cta: "Clear next step ke saath memorable ending dein.",
    voice: ["Rukiye, yeh story ek naye idea se shuru hoti hai.","Har din ek nayi challenge saamne aati hai.","Lekin sahi raasta mile, toh change possible hai.","Ab ek naya perspective saamne aata hai.","Yeh solution kaam ko simple banata hai.","Har chhoti detail milkar better experience banati hai.","Result hai ek smarter aur better experience.","Aaj hi apna next step lijiye."]
  },
  English: {
    hook: "Open with a striking visual that earns the viewer's attention.",
    context: "Establish the setting, audience, and central problem.",
    tension: "Show the challenge through a relatable human moment.",
    shift: "Introduce a visual turn that changes the story's direction.",
    solution: "Reveal the central idea or solution with clarity.",
    detail: "Use close-up shots to show the details that matter.",
    result: "Demonstrate the outcome and the transformation.",
    cta: "Close with one memorable and specific next step.",
    voice: ["Wait — this story starts with a fresh idea.","Every day brings a new challenge.","With the right path, meaningful change is possible.","A new perspective changes the direction.","This solution makes the work simpler.","Small details create a better experience.","The result is a smarter, clearer experience.","Take your next step today."]
  }
};

const titles = ["The Hook","The Context","The Challenge","The Shift","The Solution","The Details","The Result","The Call to Action"];
const keys = ["hook","context","tension","shift","solution","detail","result","cta"] as const;

export async function POST(request: Request) {
  let raw: unknown;
  try {
    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > 12_000) {
      return NextResponse.json({ error: "Creative brief request is too large. Keep it under 12 KB." }, { status: 413 });
    }
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > 12_000) {
          await reader.cancel();
          return NextResponse.json({ error: "Creative brief request is too large. Keep it under 12 KB." }, { status: 413 });
        }
        chunks.push(value);
      }
    }
    const bodyBytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bodyBytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    raw = JSON.parse(new TextDecoder().decode(bodyBytes));
  } catch {
    return NextResponse.json({ error: "Please send a valid JSON creative brief." }, { status: 400 });
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ error: "The request body must be a JSON object." }, { status: 400 });
  }
  const input = raw as Record<string, unknown>;
  const promptInput = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (promptInput.length < 8) {
    return NextResponse.json({ error: "Please describe your video in at least 8 characters." }, { status: 400 });
  }
  const prompt = promptInput.slice(0, 1000);
  const language = pick(input.language, ["Hindi", "Hinglish", "English"], "Hindi") as PlanInput["language"];
  const durationValue = typeof input.duration === "string" ? input.duration : "60 seconds";
  const durationMatch = durationValue.match(/^\s*(\d{1,3})\s*(?:seconds?)?\s*$/i);
  const durationSeconds = Math.min(180, Math.max(15, durationMatch ? Number(durationMatch[1]) : 60));
  const tone = pick(input.tone, allowedTones, "Cinematic");
  const audience = pick(input.audience, allowedAudiences, "General Public");
  const voiceStyle = pick(input.voiceStyle, allowedVoiceStyles, "Match Character");
  const format = pick(input.format, allowedFormats, "YouTube Short");
  const ratio = pick(input.ratio, allowedRatios, "9:16 Vertical");
  const sceneCount = durationSeconds <= 30 ? 4 : durationSeconds <= 60 ? 8 : durationSeconds <= 90 ? 9 : 12;
  const selected = copy[language];
  const words = prompt.replace(/[.,!?;:]/g, " ").split(/\s+/).filter(Boolean);
  const subject = words.slice(0, 12).join(" ");
  const secondsPerScene = durationSeconds / sceneCount;

  const cameraSet = ["24mm wide lens, deep focus","35mm lens, natural perspective","50mm lens, shallow depth of field","35mm lens, controlled composition","50mm hero close-up","85mm macro detail","35mm balanced medium-wide","50mm locked-off closing frame"];
  const movementSet = ["Slow push-in to establish the subject","Gentle lateral dolly revealing the setting","Subtle handheld movement to add human tension","Smooth pan following the turning point","Controlled push-in for the reveal","Short macro slider move across key details","Slow pull-back to reveal the outcome","Static composed frame with a clean end hold"];
  const audioSet = ["Soft atmospheric opening with a restrained impact","Low ambient bed; keep narration clear","Build a subtle pulse and natural room tone","Use a short transition swell without overpowering speech","Warm tonal lift at the reveal","Light tactile foley matching the close-up details","Resolve the music into a confident, calm bed","Finish with a brief sonic logo or clean silence"];
  const scenes = Array.from({ length: sceneCount }, (_, index) => {
    const key = keys[Math.round(index * (keys.length - 1) / (sceneCount - 1))];
    const start = Math.round(index * secondsPerScene);
    const end = Math.round((index + 1) * secondsPerScene);
    const visual = selected[key];
    return {
      id: `scene-${index + 1}`,
      title: titles[Math.round(index * (titles.length - 1) / (sceneCount - 1))],
      time: `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}–${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`,
      durationSeconds: end - start,
      visual: `${visual} Subject: “${subject}”. Audience: ${audience}. Visual tone: ${tone}. Format: ${format}; frame: ${ratio}. Keep the subject and visual style consistent across scenes.`,
      voice: selected.voice[Math.round(index * 7 / (sceneCount - 1))],
      voiceDirection: voiceStyle === "Match Character" ? "Match the speaking character\u2019s established voice identity and keep it consistent across scenes." : `Use a ${voiceStyle.toLowerCase()} voice consistently across scenes.`,
      audienceDirection: `Shape pacing, vocabulary and examples for ${audience.toLowerCase()}.`,
      mood: tone,
      shot: ["Wide establishing shot","Medium shot","Close-up","Tracking transition","Hero reveal","Detail montage","Result shot","Closing frame"][Math.round(index * 7 / (sceneCount - 1))],
      camera: cameraSet[Math.round(index * 7 / (sceneCount - 1))],
      movement: movementSet[Math.round(index * 7 / (sceneCount - 1))],
      audio: audioSet[Math.round(index * 7 / (sceneCount - 1))],
      imagePrompt: `Create a ${tone.toLowerCase()} ${ratio.toLowerCase()} cinematic frame for ${audience.toLowerCase()}: ${prompt.slice(0, 350)}. Scene beat: ${titles[Math.round(index * 7 / (sceneCount - 1))]}. Subject: ${subject}. Composition: ${cameraSet[Math.round(index * 7 / (sceneCount - 1))]}. Keep subject identity, wardrobe, props, lighting direction and color grade consistent with every other scene. No text, captions, logos or watermarks.`
    };
  });

  return NextResponse.json({
    project: { prompt, format, durationSeconds, language, ratio, tone, audience, voiceStyle },
    scenes,
    planner: { mode: "local-template", label: "Local production planner", usesExternalAI: false },
    disclaimer: "This is a structured production outline generated with local templates. It is not AI-generated media, and no images, audio, or video files have been rendered."
  });
}
