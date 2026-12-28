import { page } from "../../lib/page.mjs";
import { readClips } from "../../lib/clips.mjs";
import { readLines } from "../../lib/content.mjs";
export const dynamic = "force-static";
export const GET = () => page("new-year.html", { CLIPS: readClips().clips, DARES: readLines("dares.txt").lines });
