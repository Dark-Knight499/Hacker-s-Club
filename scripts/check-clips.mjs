import { readClips } from "../lib/clips.mjs";
const { clips, problems } = readClips();
if (problems.length) { console.error("\nPlease fix these in public/clips:\n\n- " + problems.join("\n- ") + "\n"); process.exit(1); }
console.log(`${clips.length} clips ready: ${clips.map(c => c.id).join(", ")}`);
