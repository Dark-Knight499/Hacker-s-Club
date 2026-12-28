import { page } from "../../../lib/page.mjs";
export const dynamic = "force-static";
const bucket = () => { try { return new URL(process.env.UPLOADS_ENDPOINT).origin; } catch { return ""; } }; // the one other place this page may send to
export const GET = () => page("add.html", {}, {}, bucket());
