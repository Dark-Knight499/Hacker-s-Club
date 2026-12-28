import { page } from "../../lib/page.mjs";
import { readClips } from "../../lib/clips.mjs";
export const dynamic = "force-static";
export const GET = () => page("new-year.html", { CLIPS: readClips().clips });
