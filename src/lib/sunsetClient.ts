import type { OSAction, SunsetEffort, SunsetModelId, SunsetPlanId } from "./types";

export interface SunsetRequestPayload {
  message: string;
  history: Array<{ role: "eu" | "ia"; text: string }>;
  context: Record<string, unknown>;
  plan: SunsetPlanId;
  modelId: SunsetModelId;
  effort: SunsetEffort;
  mode: "chat" | "code" | "cli";
  activePlugins: string[];
  currentHtml?: string;
}

export interface SunsetClientResponse {
  reply?: string;
  actions?: OSAction[];
  error?: string;
}

export type SunsetCustomAiHandler = (
  payload: SunsetRequestPayload
) => Promise<SunsetClientResponse | string> | SunsetClientResponse | string;

declare global {
  interface Window {
    SUNSET_CUSTOM_AI?: SunsetCustomAiHandler;
    SUNSET_AI_ENDPOINT?: string;
  }
}

export async function callSunsetAi(
  payload: SunsetRequestPayload,
  win: Partial<Window> | undefined = typeof window !== "undefined" ? window : undefined
): Promise<{ ok: boolean; reply?: string; actions: OSAction[]; error?: string }> {
  const customHandler = win?.SUNSET_CUSTOM_AI;
  if (typeof customHandler === "function") {
    try {
      const result = await customHandler(payload);
      if (typeof result === "string") {
        return { ok: Boolean(result.trim()), reply: result, actions: [] };
      }
      if (result?.error) {
        return { ok: false, actions: [], error: result.error };
      }
      return {
        ok: Boolean(result?.reply?.trim()),
        reply: result?.reply,
        actions: Array.isArray(result?.actions) ? result.actions : [],
        error: result?.reply?.trim()
          ? undefined
          : "A IA customizada não retornou resposta.",
      };
    } catch (err) {
      return {
        ok: false,
        actions: [],
        error:
          err instanceof Error
            ? err.message
            : "Erro ao chamar a IA customizada.",
      };
    }
  }

  const endpoint =
    typeof win?.SUNSET_AI_ENDPOINT === "string" && win.SUNSET_AI_ENDPOINT.trim()
      ? win.SUNSET_AI_ENDPOINT.trim()
      : "/api/sunset";

  const isLocalFileWithoutRemoteEndpoint =
    win?.location?.protocol === "file:" && endpoint.startsWith("/");

  if (isLocalFileWithoutRemoteEndpoint) {
    return {
      ok: false,
      actions: [],
      error:
        "Modo HTML standalone offline: adicione sua IA em <script id=\"sunset-ai-adapter\"> dentro do arco-os.html ou aponte window.SUNSET_AI_ENDPOINT para o seu servidor.",
    };
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as SunsetClientResponse;
    if (!res.ok || !data.reply) {
      return {
        ok: false,
        actions: [],
        error:
          data.error ||
          "Não foi possível conectar à IA do Sunset agora. Tente novamente.",
      };
    }

    return {
      ok: true,
      reply: data.reply,
      actions: Array.isArray(data.actions) ? data.actions : [],
    };
  } catch {
    return {
      ok: false,
      actions: [],
      error:
        "Sem conexão com o servidor do Sunset. Verifique sua internet ou configure sua própria IA em window.SUNSET_CUSTOM_AI.",
    };
  }
}
