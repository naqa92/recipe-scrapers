import { getText } from "../helpers.ts";
import { FieldMissing } from "../schemaorg.ts";
import { Scraper } from "../scraper.ts";
import { normalizeString } from "../utils.ts";

export const hosts = ["dagelijksekost.vrt.be"];

export default class extends Scraper {
  /** The JSON-LD only carries the first steps. */
  override instructions(): string {
    const steps = this.$('[data-testid="instructions-web"]').first().find('[data-testid="recipe-instruction"] p').toArray();
    if (!steps.length) throw new FieldMissing("instructions");
    return steps.map((step) => normalizeString(getText(this.$(step)))).join("\n");
  }
}
