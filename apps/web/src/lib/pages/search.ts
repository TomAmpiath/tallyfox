import MiniSearch from "minisearch";
import type { Page } from "../db/schema";

export interface CreatePagesSearchIndexOptions {
  contentTextByPageId?: ReadonlyMap<string, string>;
  untitledLabel?: string;
  includeBody?: boolean;
  titleOverrides?: ReadonlyMap<string, string>;
}

interface NormalizedSearchDoc {
  id: string;
  normalizedTitle: string;
  normalizedBody: string;
}

export interface PagesSearchIndex {
  miniSearch: MiniSearch<{ id: string; title: string; body?: string }>;
  docs: NormalizedSearchDoc[];
  includeBody: boolean;
}

/** Normalizes text by stripping diacritics and lowercasing for search indexing and matching. */
export function normalizePageSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Builds a reusable MiniSearch index and pre-normalized document records for pages. */
export function createPagesSearchIndex(
  pages: readonly Pick<Page, "id" | "title">[],
  options: CreatePagesSearchIndexOptions = {},
): PagesSearchIndex {
  const {
    contentTextByPageId,
    untitledLabel = "",
    includeBody = true,
    titleOverrides,
  } = options;

  const miniSearch = new MiniSearch<{
    id: string;
    title: string;
    body?: string;
  }>({
    idField: "id",
    fields: includeBody ? ["title", "body"] : ["title"],
    processTerm: (term) => {
      const normalized = normalizePageSearchText(term);
      return normalized.length > 0 ? normalized : null;
    },
  });

  const docs: NormalizedSearchDoc[] = [];
  const indexedDocs: { id: string; title: string; body?: string }[] = [];

  for (const page of pages) {
    const title =
      (titleOverrides?.get(page.id) ?? page.title).trim() || untitledLabel;
    const body = includeBody ? (contentTextByPageId?.get(page.id) ?? "") : "";

    docs.push({
      id: page.id,
      normalizedTitle: normalizePageSearchText(title),
      normalizedBody: includeBody ? normalizePageSearchText(body) : "",
    });

    indexedDocs.push(
      includeBody ? { id: page.id, title, body } : { id: page.id, title },
    );
  }

  miniSearch.addAll(indexedDocs);

  return {
    miniSearch,
    docs,
    includeBody,
  };
}

/** Queries a `PagesSearchIndex` and returns page ID -> relevance score, or `null` when query is blank. */
export function searchPagesIndex(
  index: PagesSearchIndex,
  query: string,
): Map<string, number> | null {
  const trimmed = query.trim();
  if (!trimmed) {
    return null;
  }

  const whitespaceTerms = normalizePageSearchText(trimmed)
    .split(/\s+/)
    .filter((term) => term.length > 0);
  if (whitespaceTerms.length === 0) {
    return null;
  }

  const hasCjk =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(
      trimmed,
    );
  const hasSymbolOnlyTerm = whitespaceTerms.some(
    (term) => !/[\p{L}\p{N}]/u.test(term),
  );

  const scores = new Map<string, number>();

  if (!hasSymbolOnlyTerm) {
    const results = index.miniSearch.search(trimmed, {
      combineWith: "AND",
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 0.2 : false),
      boost: index.includeBody ? { title: 3, body: 1 } : { title: 1 },
    });
    for (const result of results) {
      scores.set(String(result.id), result.score);
    }
  }

  const miniSearchHitCount = scores.size;
  if (hasSymbolOnlyTerm || miniSearchHitCount === 0 || hasCjk) {
    let fallbackScale = 1;
    if (miniSearchHitCount > 0) {
      let minMiniSearchScore = Number.POSITIVE_INFINITY;
      for (const score of scores.values()) {
        if (score < minMiniSearchScore) {
          minMiniSearchScore = score;
        }
      }
      fallbackScale = minMiniSearchScore / 4;
    }

    for (const doc of index.docs) {
      if (scores.has(doc.id)) {
        continue;
      }

      let titleHits = 0;
      let matchedAll = true;
      for (const term of whitespaceTerms) {
        const inTitle = doc.normalizedTitle.includes(term);
        const inBody = index.includeBody && doc.normalizedBody.includes(term);
        if (!inTitle && !inBody) {
          matchedAll = false;
          break;
        }
        if (inTitle) {
          titleHits += 1;
        }
      }

      if (!matchedAll) {
        continue;
      }

      const tier =
        titleHits === whitespaceTerms.length ? 3 : titleHits > 0 ? 2 : 1;
      scores.set(doc.id, tier * fallbackScale);
    }
  }

  return scores;
}
