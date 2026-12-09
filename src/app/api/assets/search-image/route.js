import { NextResponse } from "next/server";
import { toPhotoMatch } from "@/utils/catalogSearch";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];
// Backend errors the visitor can act on; their message is passed through
const PASS_THROUGH = [400, 413, 503];

const reply = (body, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (message, status) => reply({ success: false, message }, status);

export async function POST(request) {
  const type = (request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!TYPES.includes(type)) return fail("Choose a JPEG, PNG or WebP photo.", 400);

  const declared = Number(request.headers.get("content-length"));
  if (declared > MAX_BYTES) return fail("This photo is too large.", 413);

  try {
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_BYTES) return fail("This photo is too large.", 413);

    const backendBaseUrl =
      process.env.API_URL_INTERNAL ||
      process.env.NEXT_PUBLIC_BACKEND_BASE_URL ||
      "https://api.sketchshaper.com/api";

    const res = await fetch(`${backendBaseUrl}/search/image`, {
      method: "POST",
      headers: { "Content-Type": type, Accept: "application/json" },
      body,
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    const payload = await res.json().catch(() => null);

    if (res.ok && Array.isArray(payload?.data?.result)) {
      return reply({ success: true, data: { result: payload.data.result.map(toPhotoMatch) } });
    }
    if (PASS_THROUGH.includes(res.status) && payload?.message) return fail(payload.message, res.status);
    throw new Error(`Upstream photo search responded with HTTP ${res.status}`);
  } catch (error) {
    // Only the message: the photo itself is never logged
    console.error("Photo search route error:", error.message);
    return fail("Photo search failed. Please try again.", 502);
  }
}
