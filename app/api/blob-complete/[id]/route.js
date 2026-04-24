// app/api/blob-complete/[id]/route.js
//
// Vercel Blob calls this automatically when the Pi's direct upload finishes.
// We update the request status to 'ready' with the public audio URL.

import { NextResponse } from "next/server";
import { verifySignature } from "@vercel/blob";   // ensures this is really Vercel
import { updateRequest, getRequest } from "@/lib/db";

export async function POST(req, { params }) {
  // Verify it's actually Vercel calling us (not a spoofed request)
  const isValid = await verifySignature(req, process.env.BLOB_READ_WRITE_TOKEN);
  if (!isValid) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  const { url, pathname } = await req.json();
  const filename = pathname.split("/").pop();

  await updateRequest(params.id, {
    status:   "ready",
    audioUrl: url,
    title:    decodeURIComponent(filename.replace(/\.[^.]+$/, "")),
  });

  return NextResponse.json({ ok: true });
}