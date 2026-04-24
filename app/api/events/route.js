// app/api/events/route.js
//
// Server-Sent Events using Edge Runtime.
// Edge functions have no timeout, so the connection stays open indefinitely.
// We poll KV every 2 seconds and push diffs to the browser.

export const runtime = "edge";

import { getAllRequests } from "@/lib/db";

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let lastSeen = {};

      const send = (obj) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        } catch {
          // client disconnected
        }
      };

      // Send initial state
      const initial = await getAllRequests();
      send({ type: "init", requests: initial });
      lastSeen = Object.fromEntries(initial.map((r) => [r.id, r.status]));

      // Poll KV and push only changes
      const interval = setInterval(async () => {
        try {
          const current = await getAllRequests();

          for (const req of current) {
            if (!(req.id in lastSeen)) {
              // Brand-new request
              send({ type: "new_request", request: req });
              lastSeen[req.id] = req.status;
            } else if (lastSeen[req.id] !== req.status) {
              // Status changed
              send({
                type:  "status_update",
                id:    req.id,
                patch: {
                  status:   req.status,
                  title:    req.title,
                  audioUrl: req.audioUrl,
                  error:    req.error,
                },
              });
              lastSeen[req.id] = req.status;
            }
          }
        } catch {
          // KV blip — skip tick
        }
      }, 2000);

      // Heartbeat keeps proxies alive
      const heartbeat = setInterval(() => {
        try { controller.enqueue(encoder.encode(": heartbeat\n\n")); }
        catch { clearInterval(interval); clearInterval(heartbeat); }
      }, 20000);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection":    "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}