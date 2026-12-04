export function parseOllamaModelList(payload: unknown): string[] {
  if (!payload || typeof payload !== "object" || !("models" in payload) || !Array.isArray(payload.models)) {
    throw new Error("Ollama Cloud returned an invalid model list.");
  }

  const models = [...new Set(payload.models.flatMap((model: unknown) => {
    if (!model || typeof model !== "object") return [];
    const name = "name" in model && typeof model.name === "string"
      ? model.name
      : "model" in model && typeof model.model === "string"
        ? model.model
        : "";
    return name.trim() ? [name.trim()] : [];
  }))].sort((a, b) => a.localeCompare(b));

  if (models.length === 0) throw new Error("Ollama Cloud returned no model IDs.");
  return models;
}

export async function readOllamaChatStream(response: Response): Promise<string> {
  if (!response.body) throw new Error("Ollama Cloud returned an empty response stream.");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";

  function readLine(line: string) {
    if (!line.trim()) return;
    let data: unknown;
    try {
      data = JSON.parse(line);
    } catch {
      throw new Error("Ollama Cloud returned an invalid stream event.");
    }

    if (typeof data !== "object" || data === null) {
      throw new Error("Ollama Cloud returned an invalid stream event.");
    }
    if ("error" in data && typeof data.error === "string") {
      throw new Error(data.error);
    }
    if (
      "message" in data &&
      typeof data.message === "object" &&
      data.message !== null &&
      "content" in data.message &&
      typeof data.message.content === "string"
    ) {
      content += data.message.content;
    }
  }

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) readLine(line);
    if (done) break;
  }

  readLine(buffer);
  if (!content) throw new Error("Ollama Cloud returned no response content.");
  return content;
}
