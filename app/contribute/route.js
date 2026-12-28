import { page } from "../../lib/page.mjs";
import { readClips } from "../../lib/clips.mjs";
export const dynamic = "force-static";
export const GET = () => page("contribute.html", { PEOPLE: [...new Set(readClips().clips.map(c => c.by).filter(Boolean))] });
