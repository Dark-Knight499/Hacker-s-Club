import { cookies } from "next/headers";
import { form } from "../../../../lib/api.mjs";
import { arrived } from "../../../../lib/uploads.mjs";

export const maxDuration = 60;
export const POST = form(async d => arrived(String(d.id || ""), (await cookies()).get("sender")?.value || ""), "upload-done", 30);
