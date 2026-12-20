export const runtime = "nodejs";

const supportedProviders = ["openai", "gemini"] as const;

export async function GET() {
  const requestedProvider = process.env.AI_PROVIDER?.toLowerCase();
  const provider = supportedProviders.find((item) => item === requestedProvider);
  const apiKey = provider === "openai"
    ? process.env.OPENAI_API_KEY
    : provider === "gemini"
      ? process.env.GEMINI_API_KEY
      : undefined;
  const textProviderReady = Boolean(provider && apiKey?.trim());

  return Response.json({
    planner: {
      mode: "local-template",
      available: true,
      usesExternalAI: false
    },
    integrations: {
      text: {
        selectedProvider: provider ?? null,
        configured: textProviderReady,
        ready: textProviderReady
      },
      images: { configured: false, ready: false },
      voice: { configured: false, ready: false },
      video: { configured: process.env.ENABLE_PAID_VIDEO_API === "true" && Boolean(process.env.RUNWAYML_API_SECRET?.trim()), ready: process.env.ENABLE_PAID_VIDEO_API === "true" && Boolean(process.env.RUNWAYML_API_SECRET?.trim()) },
      rendering: { configured: false, ready: false }
    },
    security: {
      secretsExposed: false,
      note: "Only integration readiness is reported. Secret values are never returned."
    }
  });
}
