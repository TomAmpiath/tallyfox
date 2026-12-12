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
  docById: Map<string, NormalizedSearchDoc>;
  includeBody: boolean;
}

/** Normalizes text by stripping diacritics and lowercasing for search indexing and matching. */
export function normalizePageSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function docContainsTerm(
  doc: NormalizedSearchDoc,
  term: string,
  includeBody: boolean,
): boolean {
  return (
    doc.normalizedTitle.includes(term) ||
    (includeBody && doc.normalizedBody.includes(term))
  );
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
  const docById = new Map<string, NormalizedSearchDoc>();
  const indexedDocs: { id: string; title: string; body?: string }[] = [];

  for (const page of pages) {
    const title =
      (titleOverrides?.get(page.id) ?? page.title).trim() || untitledLabel;
    const body = includeBody ? (contentTextByPageId?.get(page.id) ?? "") : "";

    const docRecord: NormalizedSearchDoc = {
      id: page.id,
      normalizedTitle: normalizePageSearchText(title),
      normalizedBody: includeBody ? normalizePageSearchText(body) : "",
    };
    docs.push(docRecord);
    docById.set(page.id, docRecord);

    indexedDocs.push(
      includeBody ? { id: page.id, title, body } : { id: page.id, title },
    );
  }

  miniSearch.addAll(indexedDocs);

  return {
    miniSearch,
    docs,
    docById,
    includeBody,
  };
}

/** Queries a `PagesSearchIndex` and returns page ID -> relevance score, or `null` when query is blank. */
export function searchPagesIndex(
  index: PagesSearchIndex,
  query: string,
  allowedIds?: ReadonlySet<string>,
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
  const symbolOnlyTerms = whitespaceTerms.filter(
    (term) => !/[\p{L}\p{N}]/u.test(term),
  );
  const hasSymbolToken = whitespaceTerms.some((term) =>
    /[^\p{L}\p{N}]/u.test(term),
  );
  const hasAlphanumericTerm = whitespaceTerms.some((term) =>
    /[\p{L}\p{N}]/u.test(term),
  );

  const miniSearchMatches: {
    id: string;
    score: number;
    isTitleHit: boolean;
    allSymbolsInTitle: boolean;
  }[] = [];

  if (hasAlphanumericTerm) {
    const results = index.miniSearch.search(trimmed, {
      combineWith: "AND",
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 0.2 : false),
      boost: index.includeBody ? { title: 3, body: 1 } : { title: 1 },
    });
    for (const result of results) {
      const id = String(result.id);
      if (allowedIds && !allowedIds.has(id)) {
        continue;
      }
      const doc = index.docById.get(id);
      if (!doc) {
        continue;
      }
      if (
        symbolOnlyTerms.length > 0 &&
        !symbolOnlyTerms.every((sym) =>
          docContainsTerm(doc, sym, index.includeBody),
        )
      ) {
        continue;
      }
      const isTitleHit = Object.values(result.match).some((fields) =>
        fields.includes("title"),
      );
      const allSymbolsInTitle =
        symbolOnlyTerms.length === 0 ||
        symbolOnlyTerms.every((sym) => doc.normalizedTitle.includes(sym));
      miniSearchMatches.push({
        id,
        score: result.score,
        isTitleHit,
        allSymbolsInTitle,
      });
    }
  }

  const maxScore = Math.max(0, ...miniSearchMatches.map((m) => m.score));
  const bandUnit = maxScore + 10;
  const scores = new Map<string, number>();

  for (const match of miniSearchMatches) {
    const bandScore = match.isTitleHit
      ? match.allSymbolsInTitle
        ? 4 * bandUnit + match.score
        : 2 * bandUnit + match.score
      : 1 * bandUnit + match.score;
    scores.set(match.id, bandScore);
  }

  if (miniSearchMatches.length === 0 || hasCjk || hasSymbolToken) {
    for (const doc of index.docs) {
      if ((allowedIds && !allowedIds.has(doc.id)) || scores.has(doc.id)) {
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
      scores.set(doc.id, tier * bandUnit);
    }
  }

  return scores;
}
