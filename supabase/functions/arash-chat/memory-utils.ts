export type MemoryRecord = {
  content?: string | null;
  tags?: string[] | null;
  memory_layer?: string | null;
  importance?: number | null;
  confidence?: number | null;
  updated_at?: string | null;
};

export type RankedMemory<T extends MemoryRecord> = {
  memory: T;
  score: number;
};

const STOP_WORDS = new Set([
  "برای", "این", "اون", "آن", "یک", "من", "تو", "ما", "شما", "است", "هست",
  "بود", "شود", "کرد", "کن", "چی", "چیه", "چطور", "چگونه", "درباره",
  "میشه", "میخوام", "میخواهم", "لطفا", "خواهش", "خودم", "خودش", "همین",
  "اما", "اگر", "چون", "بعد", "قبل", "باید", "باشه", "باشد", "هستم",
]);

/** Normalize Persian/Arabic variants before token and phrase matching. */
export function normalizeMemoryText(value: unknown): string {
  return String(value ?? "")
    .toLocaleLowerCase("fa")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u200c\u200d\u200e\u200f\uFEFF]/g, " ")
    .replace(/ـ/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Rank only the memory rows already scoped to the current user by the caller.
 * The optional clock makes recency scoring deterministic in tests.
 */
export function rankMemories<T extends MemoryRecord>(
  query: string,
  rows: T[],
  nowMs = Date.now(),
): RankedMemory<T>[] {
  const normalizedQuery = normalizeMemoryText(query);
  const queryTerms = [...new Set(
    (normalizedQuery.match(/[\p{L}\p{N}]{3,}/gu) ?? [])
      .filter((term) => !STOP_WORDS.has(term)),
  )];

  return rows.map((memory) => {
    const content = normalizeMemoryText(memory.content);
    const tags = (memory.tags ?? []).map(normalizeMemoryText).filter(Boolean);
    const overlap = queryTerms.reduce((sum, term) => {
      const tagScore = tags.some((tag) => tag === term)
        ? 2.5
        : (tags.some((tag) => tag.includes(term)) ? 1.5 : 0);
      return sum + tagScore + (content.includes(term) ? 1 : 0);
    }, 0);
    const exactPhrase = normalizedQuery.length > 5 && content.includes(normalizedQuery) ? 5 : 0;
    const layerBoost = memory.memory_layer === "project"
      ? 0.8
      : (memory.memory_layer === "profile" ? 0.5 : 0);
    const importance = Math.max(1, Math.min(5, Number(memory.importance) || 1));
    const confidence = Math.max(0, Math.min(1, Number(memory.confidence) || 0.5));
    const updatedAt = memory.updated_at ? new Date(memory.updated_at).getTime() : nowMs;
    const ageDays = Number.isFinite(updatedAt) ? Math.max(0, (nowMs - updatedAt) / 86400000) : 0;
    const recency = 1 / (1 + ageDays / 90);
    return {
      memory,
      score: overlap + exactPhrase + layerBoost + importance * 0.25 + confidence * 0.2 + recency * 0.3,
    };
  }).sort((a, b) => b.score - a.score);
}
