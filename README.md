# @naqa92/recipe-scrapers

Reads the recipe of a web page: title, ingredients and their groups, steps and their sections, times, yield, photo, author, site.

A TypeScript reader written for the Stewy app, starting from the Python library [hhursev/recipe-scrapers](https://github.com/hhursev/recipe-scrapers) (MIT). It is not a mirror of that library, nor the npm package `recipe-scrapers`, and is affiliated with neither.

```sh
npm install @naqa92/recipe-scrapers
```

```ts
import { isComplete, readRecipe, scrapeHtml } from "@naqa92/recipe-scrapers";

const recipe = scrapeHtml(html, url); // a page you already have
if (isComplete(recipe)) show(recipe);

const read = await readRecipe(url, { headers: { "Accept-Language": "fr" } }); // never throws
if (read.complete) show(read.recipe);
```

Plain ESM without any Node API: it also runs on Hermes, Cloudflare Workers and Convex. The generic reader takes schema.org data (JSON-LD, then microdata); `src/sites/` overrides it only where that is not enough.

## Differences from the Python library

- No `description` (the author's introduction), ratings, equipment, cooking method or diets.
- `instructionGroups` groups the steps by `HowToSection`, and keeps section names out of the steps.
- Text stays as the page writes it: an ingredient line is never reordered.
- More tolerant: a broken JSON-LD script does not hide the next ones, an `@context` list is accepted, a `HowToStep` without text is skipped.
- `readRecipe` decodes the page with its own charset (Shift_JIS, EUC-KR…).

## Development

Node 26 and [devbox](https://www.jetify.com/devbox); the first `devbox run` turns on the pre-commit hook.

| Command | Role |
|---|---|
| `devbox run -- task test` | everything the CI checks: types, unit tests, comparison with upstream, portable bundle |
| `npm run fixtures` | downloads the upstream pages of the ported sites into `tests/fixtures/` (not versioned, not published) |
| `npx tsx scripts/parity.ts [--host a.com]` | comparison report, or the detail of one site |
| `npm run registry` | rebuilds `src/sites/index.ts` after adding a site ([docs/porting.md](docs/porting.md)) |

## Releasing

1. Set `version` in `package.json`, push it, then publish a GitHub release tagged `v<version>`.
2. `publish.yml` tests the tag and stages the package on npm through OIDC: no token exists, and the provenance is attached.
3. Approve it with 2FA in the *Staged Packages* tab of npmjs.com. Nothing is public before that.

## License

MIT, see [LICENSE](LICENSE). The code derives from recipe-scrapers (© The recipe-scrapers contributors).
