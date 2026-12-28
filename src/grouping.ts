// Port of recipe_scrapers/_grouping_utils.py.
import type { CheerioAPI } from "cheerio/slim";
import { normalizeString } from "./utils.ts";

export type IngredientGroup = { ingredients: string[]; purpose: string | null };

const FRACTIONS: Record<string, string> = {
  "½": "1/2",
  "⅓": "1/3",
  "⅔": "2/3",
  "¼": "1/4",
  "¾": "3/4",
  "⅕": "1/5",
  "⅖": "2/5",
  "⅗": "3/5",
  "⅘": "4/5",
  "⅙": "1/6",
  "⅚": "5/6",
  "⅛": "1/8",
  "⅜": "3/8",
  "⅝": "5/8",
  "⅞": "7/8",
};

const DEFAULT_GROUPINGS: [string[], string[]][] = [
  [
    [".wprm-recipe-ingredient-group h4", ".wprm-recipe-group-name"],
    [".wprm-recipe-ingredient", ".wprm-recipe-ingredients li"],
  ],
  [
    [".tasty-recipes-ingredients-body p strong", ".tasty-recipes-ingredients h4"],
    [".tasty-recipes-ingredients-body ul li", ".tasty-recipes-ingredients ul li"],
  ],
  [[".mm-recipes-structured-ingredients__list-heading"], [".mm-recipes-structured-ingredients__list-item"]],
  [[".mv-create-ingredients h4"], [".mv-create-ingredients li"]],
];

export function normalizeFractions(text: string): string {
  let t = text;
  for (const [u, a] of Object.entries(FRACTIONS)) t = t.replaceAll(u, a);
  return t;
}

/** Dice coefficient on code-point bigrams, as Python slices str. */
export function scoreSentenceSimilarity(first: string, second: string): number {
  if (first === second) return 1;
  const a = [...first];
  const b = [...second];
  if (a.length < 2 || b.length < 2) return 0;
  const bigrams = (s: string[]) => new Set(s.slice(0, -1).map((c, i) => c + s[i + 1]));
  const x = bigrams(a);
  const y = bigrams(b);
  let inter = 0;
  for (const g of x) if (y.has(g)) inter++;
  return (2 * inter) / (x.size + y.size);
}

/**
 * Column given to each row of a square cost matrix, each column once, for the lowest total cost:
 * Hungarian algorithm with potentials, https://cp-algorithms.com/graph/hungarian-algorithm.html.
 */
function assign(cost: number[][]): number[] {
  const n = cost.length;
  const u = new Array<number>(n + 1).fill(0);
  const v = new Array<number>(n + 1).fill(0);
  /** Row held by each column, from 1; 0 is none. */
  const rowOf = new Array<number>(n + 1).fill(0);
  const way = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    rowOf[0] = i;
    let col = 0;
    const min = new Array<number>(n + 1).fill(Infinity);
    const used = new Array<boolean>(n + 1).fill(false);
    do {
      used[col] = true;
      const row = rowOf[col]!;
      let delta = Infinity;
      let next = 0;
      for (let j = 1; j <= n; j++) {
        if (used[j]) continue;
        const reduced = cost[row - 1]![j - 1]! - u[row]! - v[j]!;
        if (reduced < min[j]!) {
          min[j] = reduced;
          way[j] = col;
        }
        if (min[j]! < delta) {
          delta = min[j]!;
          next = j;
        }
      }
      for (let j = 0; j <= n; j++) {
        if (used[j]) {
          u[rowOf[j]!]! += delta;
          v[j]! -= delta;
        } else min[j]! -= delta;
      }
      col = next;
    } while (rowOf[col] !== 0);
    while (col) {
      rowOf[col] = rowOf[way[col]!]!;
      col = way[col]!;
    }
  }
  const columns = new Array<number>(n);
  for (let j = 1; j <= n; j++) columns[rowOf[j]! - 1] = j - 1;
  return columns;
}

export function groupIngredients($: CheerioAPI, ingredients: string[], heading?: string, element?: string): IngredientGroup[] {
  if (!heading || !element) {
    outer: for (const [headings, elements] of DEFAULT_GROUPINGS) {
      for (const h of headings) {
        for (const e of elements) {
          if ($(h).length && $(e).length) {
            heading = h;
            element = e;
            break outer;
          }
        }
      }
    }
  }
  if (!heading || !element) return [{ ingredients, purpose: null }];

  const found = $(element);
  if (found.length !== ingredients.length) {
    throw new Error(`Found ${found.length} grouped ingredients but was expecting to find ${ingredients.length}.`);
  }
  const headings: (string | null)[] = [];
  const texts: string[] = [];
  let current: string | null = null;
  $(`${heading}, ${element}`).each((_, el) => {
    const text = normalizeString($(el).text());
    if ($(el).is(heading!)) current = text || null;
    else {
      headings.push(current);
      texts.push(normalizeFractions(text));
    }
  });
  // Matched all at once: line by line, two look-alike lines would take the same ingredient and drop the other.
  const targets = ingredients.map(normalizeFractions);
  const matches = assign(texts.map((text) => targets.map((target) => 1 - scoreSentenceSimilarity(text, target))));
  const groups = new Map<string | null, string[]>();
  matches.forEach((match, i) => {
    const purpose = headings[i]!;
    groups.set(purpose, [...(groups.get(purpose) ?? []), ingredients[match]!]);
  });
  return [...groups].map(([purpose, items]) => ({ purpose, ingredients: items }));
}
