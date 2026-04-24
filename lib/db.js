// lib/db.js — thin wrapper around Vercel KV
import { kv } from "@vercel/kv";

const LIST_KEY = "requests";

export async function getAllRequests() {
  const ids = (await kv.lrange(LIST_KEY, 0, -1)) ?? [];
  if (!ids.length) return [];
  const items = await Promise.all(ids.map((id) => kv.hgetall(`req:${id}`)));
  return items.filter(Boolean);
}

export async function getRequest(id) {
  return kv.hgetall(`req:${id}`);
}

export async function createRequest(entry) {
  await kv.hset(`req:${entry.id}`, entry);
  await kv.lpush(LIST_KEY, entry.id);
  return entry;
}

export async function updateRequest(id, patch) {
  const existing = await kv.hgetall(`req:${id}`);
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  await kv.hset(`req:${id}`, updated);
  return updated;
}