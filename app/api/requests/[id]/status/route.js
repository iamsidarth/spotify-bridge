// app/api/requests/[id]/status/route.js
import { NextResponse } from "next/server";
import { updateRequest } from "@/lib/db";

export const runtime = "edge";

const SECRET = process.env.BRIDGE_SECRET;

export async function PATCH(req, { params }) {
  if (req.headers.get("x-bridge-secret") !== SECRET) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const patch = await req.json();
  const allowed = ["status", "title", "audioUrl", "error"];
  const safe = Object.fromEntries(
    Object.entries(patch).filter(([k]) => allowed.includes(k))
  );

  const updated = await updateRequest(params.id, safe);
  if (!updated) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json(updated);
}