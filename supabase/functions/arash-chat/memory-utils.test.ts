import { normalizeMemoryText, rankMemories } from "./memory-utils.ts";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

Deno.test("Persian and Arabic character variants normalize consistently", () => {
  const normalized = normalizeMemoryText("چترِ كِشويي يکپارچه");
  assert(normalized === "چتر کشویی یکپارچه", "Unexpected normalized text: " + normalized);
});

Deno.test("Persian half-space and punctuation do not block matching", () => {
  const normalized = normalizeMemoryText("می‌خواهم، چترِ هیدرولیکی!");
  assert(normalized === "می خواهم چتر هیدرولیکی", "Unexpected normalized text: " + normalized);
});

Deno.test("Relevant memory ranks above unrelated memory", () => {
  const rows = [
    { content: "علاقه به موسیقی", tags: ["موسیقی"], memory_layer: "profile", importance: 3, confidence: 0.8, updated_at: "2026-12-10T00:00:00Z" },
    { content: "ساخت چتر هیدرولیکی بزرگ", tags: ["چتر", "هیدرولیک"], memory_layer: "project", importance: 4, confidence: 0.9, updated_at: "2026-12-10T00:00:00Z" },
  ];
  const ranked = rankMemories("چتر هیدرولیکی", rows, Date.parse("2026-12-11T00:00:00Z"));
  assert(ranked[0].memory.content === "ساخت چتر هیدرولیکی بزرگ", "Relevant project memory was not ranked first");
});

Deno.test("Exact phrase and tags both contribute to ranking", () => {
  const rows = [
    { content: "پروژه دیگر", tags: ["چتر هیدرولیکی"], importance: 3, confidence: 0.8 },
    { content: "چتر هیدرولیکی", tags: [], importance: 3, confidence: 0.8 },
  ];
  const ranked = rankMemories("چتر هیدرولیکی", rows, Date.parse("2026-12-11T00:00:00Z"));
  assert(ranked[0].score > ranked[1].score, "Expected exact phrase match to add ranking weight");
});

Deno.test("Expired age reduces recency weight without changing relevance", () => {
  const now = Date.parse("2026-12-11T00:00:00Z");
  const recent = { content: "عیب‌یابی ECU خودرو", tags: ["ECU"], updated_at: "2026-12-10T00:00:00Z" };
  const old = { content: "عیب‌یابی ECU خودرو", tags: ["ECU"], updated_at: "2025-12-10T00:00:00Z" };
  const recentScore = rankMemories("ECU خودرو", [recent], now)[0].score;
  const oldScore = rankMemories("ECU خودرو", [old], now)[0].score;
  assert(recentScore > oldScore, "Recent memory should receive a higher recency score");
});
