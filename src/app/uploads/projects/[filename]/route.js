import { NextResponse } from "next/server.js";
import { readSafeProjectUploadFile } from "../../../../modules/media/media.upload.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dynamically serves uploaded project cover images from `public/uploads/projects/`
 * so files uploaded after `next build` / `next start` remain immediately accessible
 * in production without rebuilding or restarting Next.js.
 *
 * @param {Request} _request
 * @param {{ params: Promise<{ filename: string }> }} context
 */
export async function GET(_request, { params }) {
  const resolvedParams = await params;
  const filename = resolvedParams?.filename;

  const result = await readSafeProjectUploadFile(filename);
  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.code,
        message: result.message,
      },
      {
        status: result.status,
        headers: {
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  }

  return new NextResponse(result.buffer, {
    status: 200,
    headers: {
      "Content-Type": result.mimeType,
      "Content-Length": String(result.size),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      // Uploaded filenames include timestamp + 64-bit random hex and use exclusive `wx` writes
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
