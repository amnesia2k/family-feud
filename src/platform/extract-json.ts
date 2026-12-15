/**
 * Pulls the JSON object out of an AI reply: drops ```json fences and any
 * chatter before the first "{" or after the last "}". Every game's pack
 * import goes through this.
 */
export function extractJsonObject(text: string): string {
  const unfenced = text.replace(/```(?:json)?/gi, "");
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");
  return start >= 0 && end > start ? unfenced.slice(start, end + 1) : text.trim();
}
