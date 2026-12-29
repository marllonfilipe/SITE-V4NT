// Adaptador agnóstico de provedor de IA externo para Mentor IA, Mini Experts e VANT Care.
const clean = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

export function extractExternalAiText(payload, maxChars = 4000) {
  if (!payload || typeof payload !== "object") return "";
  const candidate =
    payload.text ??
    payload.reply ??
    payload.output ??
    payload.answer ??
    payload.message?.content ??
    payload.choices?.[0]?.message?.content ??
    "";
  return clean(candidate, maxChars);
}

export async function callExternalAiProvider({
  endpoint = "",
  token = "",
  channel = "mentor_ia",
  system = "",
  messages = [],
  context = {},
  maxChars = 4000,
  timeoutMs = 25000,
  fetchImpl = fetch,
}) {
  const url = String(endpoint || "").trim();
  if (!/^https:\/\//i.test(url)) return { usedExternal: false, text: "", sources: [] };
  const headers = { "Content-Type": "application/json" };
  const secret = String(token || "").trim();
  if (secret) headers.Authorization = `Bearer ${secret}`;
  const response = await fetchImpl(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      channel: clean(channel, 40),
      system: clean(system, 4000),
      messages: Array.isArray(messages)
        ? messages.slice(-16).map((m) => ({
            role: m?.role === "assistant" ? "assistant" : "user",
            content: clean(m?.content ?? m?.text, 2000),
          })).filter((m) => m.content)
        : [],
      context: context && typeof context === "object" ? context : {},
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`external_ai_http_${response.status}`);
  const result = await response.json();
  const text = extractExternalAiText(result, maxChars);
  if (!text) throw new Error("external_ai_empty_response");
  const sources = Array.isArray(result?.sources)
    ? result.sources.map((s) => clean(s, 140)).filter(Boolean).slice(0, 8)
    : [];
  return { usedExternal: true, text, sources, model: clean(result?.model, 80) };
}
