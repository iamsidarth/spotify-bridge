// app/api/upload-url/[id]/route.js
//
// Pi calls this first → gets a signed Vercel Blob upload URL
// Pi then PUTs the MP3 directly to that URL (no 4.5 MB serverless limit)
// Pi then PATCHes /api/requests/[id]/status with { status:'ready', audioUrl, title }

import { NextResponse } from "next/server";
import { generateClientTokenFromReadWriteToken, put } from "@vercel/blob";

export const runtime = "edge";

const SECRET = process.env.BRIDGE_SECRET;

export async function POST(req, { params }) {
  if (req.headers.get("x-bridge-secret") !== SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { filename } = await req.json();
  if (!filename) return NextResponse.json({ error: "filename required" }, { status: 400 });

  // Generate a one-time client upload token scoped to this filename
  const token = await generateClientTokenFromReadWriteToken({
    token:    process.env.BLOB_READ_WRITE_TOKEN,
    pathname: `audio/${params.id}/${filename}`,
    onUploadCompleted: {
      // Vercel Blob will POST here once the Pi's upload finishes
      callbackUrl: `${process.env.NEXT_PUBLIC_BASE_URL}/api/blob-complete/${params.id}`,
    },
  });

  return NextResponse.json({ clientToken: token });
}