// npm run check: looks at everything people can add, and says exactly what to fix.
import { readClips } from "../lib/clips.mjs";
import { readLines } from "../lib/content.mjs";
const { clips, problems } = readClips(), dares = readLines("dares.txt"), rules = readLines("rules.txt"), all = [...problems.map(p => "public/clips/" + p), ...dares.problems, ...rules.problems];
if (all.length) { console.error("\nAlmost there. Please fix:\n\n- " + all.join("\n- ") + "\n"); process.exit(1); }
console.log(`All good: ${clips.length} clips (${clips.map(c => c.id).join(", ")}), ${dares.lines.length} dares, ${rules.lines.length} house rules.`);
