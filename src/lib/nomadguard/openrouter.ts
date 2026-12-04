import { CREATIVE_STRATEGY_MODEL } from "./models.ts";

const OPENROUTER_CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";

type ChatMessage = { role: "system" | "user"; content: string };

export function parseOpenRouterChatResponse(payload: unknown): string {
  if (!payload || typeof payload !== "object" || !("choices" in payload) || !Array.isArray(payload.choices)) {
    throw new Error("OpenRouter returned an invalid chat response.");
  }
  const choice = payload.choices[0];
  if (!choice || typeof choice !== "object" || !("message" in choice) || !choice.message || typeof choice.message !== "object") {
    throw new Error("OpenRouter returned no chat completion.");
  }
  const content = "content" in choice.message ? choice.message.content : null;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("OpenRouter returned no message content.");
  }
  return content.trim();
}

export async function completeOpenRouterChat(
  apiKey: string,
  messages: ChatMessage[],
  timeoutMs: number,
): Promise<string> {
  const response = await fetch(OPENROUTER_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: CREATIVE_STRATEGY_MODEL,
      messages,
      reasoning: { enabled: true },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`OpenRouter returned ${response.status} while generating creative strategy.`);
  }
  return parseOpenRouterChatResponse(await response.json());
}
