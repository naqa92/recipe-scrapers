import type { IngredientGroup } from "../grouping.ts";
import { Scraper } from "../scraper.ts";

export const hosts = ["mindmegette.hu"];

const HEADING = ".ingredients-wrapper .ingredients-group";
const ELEMENT = ".ingredients-wrapper .ingredients-meta";

export default class extends Scraper {
  /** The site name is sometimes repeated. */
  override title(): string | undefined {
    return super.title()?.replace(/(\s*\|\s*Mindmegette\.hu)+$/, "");
  }

  override ingredientGroups(): IngredientGroup[] {
    return this.$(HEADING).length ? this.groupBy(HEADING, ELEMENT) : super.ingredientGroups();
  }

  /** Step names only number the steps ("1. lépés"). */
  override instructions(): string {
    return super
      .instructions()
      .split("\n")
      .filter((line) => !/^\d+\.\s*lépés$/i.test(line))
      .join("\n");
  }
}
