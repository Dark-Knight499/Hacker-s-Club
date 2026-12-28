// The list of scenes, made once per deployment. Open pages look here for new ones.
import { readClips } from "../../../lib/clips.mjs";
export const dynamic = "force-static";
export const GET = () => Response.json(readClips().clips);
