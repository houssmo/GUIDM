import type { AiConfig } from "./types";
import { ANALYSIS_SYSTEM_PROMPT, buildFichePrompt } from "./prompt";

const TIMEOUT_MS = 55_000;
const MAX_OUTPUT_TOKENS = 6_000;

export class AiError extends Error {
  status: number;
  detail: string;

  constructor(status: number, detail = "") {
    super(detail ? `Le service d'analyse a renvoyé le statut ${status} : ${detail}` : `Le service d'analyse a renvoyé le statut ${status}.`);
    this.name = "AiError";
    this.status = status;
    this.detail = detail;
  }
}

async function readEnv(name: string): Promise<string | undefined> {
  const direct = process.env[name];
  if (direct && direct.trim().length > 0) return direct.trim();

  try {
    const mod = await import("@opennextjs/cloudflare");
    const context = (await mod.getCloudflareContext({ async: true })) as unknown as {
      env?: Record<string, unknown>;
    };
    const value = context?.env?.[name];
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
  } catch {
    // Le contexte Workers n'est pas disponible en développement local.
  }
  return undefined;
}

function looksLikeAnthropicKey(key: string | undefined): boolean {
  return Boolean(key && key.startsWith("sk-ant-"));
}

export async function getAiConfig(): Promise<AiConfig | null> {
  const [providerEnv, explicitModel, explicitBase, anthropicKey, openaiKey, zaiKey, genericKey] =
    await Promise.all([
      readEnv("GUIDM_AI_PROVIDER"),
      readEnv("GUIDM_AI_MODEL"),
      readEnv("GUIDM_AI_BASE_URL"),
      readEnv("ANTHROPIC_API_KEY"),
      readEnv("OPENAI_API_KEY"),
      readEnv("ZAI_API_KEY"),
      readEnv("GUIDM_AI_API_KEY"),
    ]);

  const provider = providerEnv?.toLowerCase();
  const anthropicByPrefix = looksLikeAnthropicKey(openaiKey) || looksLikeAnthropicKey(genericKey);
  const useAnthropic = provider === "anthropic" || Boolean(anthropicKey) || (provider !== "openai" && anthropicByPrefix);

  if (useAnthropic) {
    const apiKey =
      anthropicKey ?? (anthropicByPrefix ? genericKey ?? openaiKey : undefined);
    if (!apiKey) return null;
    return {
      provider: "anthropic",
      apiKey,
      baseUrl: (explicitBase ?? "https://api.anthropic.com/v1").replace(/\/+$/, ""),
      model: explicitModel ?? "claude-sonnet-5-5",
    };
  }

  const apiKey = genericKey ?? openaiKey ?? zaiKey;
  if (!apiKey) return null;

  const isZai = Boolean(zaiKey) && !openaiKey && !genericKey;
  return {
    provider: "openai",
    apiKey,
    baseUrl: (explicitBase ?? (isZai ? "https://api.z.ai/api/paas/v4" : "https://freebuff.com/api/v1/paid")).replace(
      /\/+$/,
      "",
    ),
    model: explicitModel ?? (isZai ? "glm-4-flash" : "deepseek/deepseek-v4-flash"),
  };
}

export async function getAiStatus(): Promise<{
  configured: boolean;
  provider: AiConfig["provider"] | null;
  model: string;
}> {
  const config = await getAiConfig();
  return config
    ? { configured: true, provider: config.provider, model: config.model }
    : { configured: false, provider: null, model: "déterministe" };
}

function endpoint(baseUrl: string, suffix: string): string {
  return baseUrl.endsWith(suffix) ? baseUrl : `${baseUrl}${suffix}`;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) {
      const raw = await response.text();
      let detail = "";
      try {
        const body = JSON.parse(raw) as {
          error?: { message?: string };
          message?: string;
        };
        detail = body.error?.message ?? body.message ?? "";
      } catch {
        detail = raw;
      }
      throw new AiError(response.status, detail.slice(0, 300));
    }
    return (await response.json()) as unknown;
  } catch (error) {
    if (error instanceof AiError) throw error;
    throw new AiError(0, error instanceof Error ? error.message : "Erreur réseau");
  } finally {
    clearTimeout(timer);
  }
}

function textFromAnthropic(payload: unknown): string {
  const data = payload as { content?: Array<{ type?: string; text?: string }> };
  return (data?.content ?? [])
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n");
}

function textFromOpenAi(payload: unknown): string {
  const data = payload as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  return data?.choices?.[0]?.message?.content ?? "";
}

export async function requestPrompt(
  config: AiConfig,
  system: string,
  user: string,
): Promise<string> {
  if (config.provider === "anthropic") {
    const payload = await postJson(
      endpoint(config.baseUrl, "/messages"),
      {
        "x-api-key": config.apiKey,
        "anthropic-version": "2023-06-01",
      },
      {
        model: config.model,
        max_tokens: MAX_OUTPUT_TOKENS,
        system,
        messages: [{ role: "user", content: user }],
        ...(config.model === "claude-sonnet-5-5"
          ? {
              // L'extraction ne nécessite pas de raisonnement préalable long.
              thinking: { type: "between_tools" },
              output_config: { effort: "low" },
            }
          : {}),
      },
    );
    return textFromAnthropic(payload);
  }

  const payload = await postJson(
    endpoint(config.baseUrl, "/chat/completions"),
    { authorization: `Bearer ${config.apiKey}` },
    {
      model: config.model,
      max_tokens: MAX_OUTPUT_TOKENS,
      temperature: 0.1,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    },
  );
  return textFromOpenAi(payload);
}

export async function requestAnalysis(config: AiConfig, fiche: string): Promise<string> {
  return requestPrompt(config, ANALYSIS_SYSTEM_PROMPT, buildFichePrompt(fiche));
}
