// app/api/requests/route.js
import { NextResponse } from "next/server";
import { v4 as uuid } from "uuid";           // install: npm i uuid
import { getAllRequests, createRequest } from "@/lib/db";

export const runtime = "edge";

export async function GET() {
  const requests = await getAllRequests();
  return NextResponse.json({ requests });
}

export async function POST(req) {
  const { query } = await req.json();
  if (!query?.trim()) {
    return NextResponse.json({ error: "query required" }, { status: 400 });
  }

  const entry = {
    id:       uuid(),
    query:    query.trim(),
    status:   "pending",
    title:    null,
    audioUrl: null,
    error:    null,
    created:  Date.now(),
  };

  await createRequest(entry);
  return NextResponse.json(entry, { status: 201 });
}