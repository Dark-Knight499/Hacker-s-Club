import { readLines } from "../lib/content.mjs";
import { page } from "../lib/page.mjs";
export const dynamic = "force-static";
export const GET = () => page("home.html", {}, { RULES: readLines("rules.txt").lines });
