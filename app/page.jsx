// app/page.jsx  — "use client" so we can use hooks + SSE
"use client";
import { useState, useEffect, useRef } from "react";

export default function Page() {
  const [requests, setRequests] = useState([]);
  const [input, setInput]       = useState("");
  const inputRef                = useRef(null);

  /* ── SSE connection ──────────────────────────────────────────────────── */
  useEffect(() => {
    let es;

    function connect() {
      es = new EventSource("/api/events");

      es.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "init") {
          setRequests(msg.requests);
        } else if (msg.type === "new_request") {
          setRequests((prev) => [...prev, { ...msg.request, _new: true }]);
        } else if (msg.type === "status_update") {
          setRequests((prev) =>
            prev.map((r) => r.id === msg.id ? { ...r, ...msg.patch } : r)
          );
        }
      };

      es.onerror = () => {
        es.close();
        setTimeout(connect, 3000);
      };
    }

    connect();
    return () => es?.close();
  }, []);

  /* ── submit ──────────────────────────────────────────────────────────── */
  async function submit() {
    const q = input.trim();
    if (!q) return;
    setInput("");
    await fetch("/api/requests", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ query: q }),
    });
  }

  /* ── render ──────────────────────────────────────────────────────────── */
  const sorted = [...requests].sort((a, b) => b.created - a.created);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=DM+Sans:wght@300;500&display=swap');
        :root {
          --g: #1DB954; --g2: #159040; --dark: #080808;
          --card: #111213; --border: #1e1f21; --text: #e8e8e8; --muted: #555;
        }
        *, *::before, *::after { box-sizing: border-box; margin:0; padding:0; }
        body { background: var(--dark); color: var(--text);
               font-family: 'DM Sans', sans-serif; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:.2} }
        @keyframes flashIn { from{background:#0d2b16} to{background:transparent} }
      `}</style>

      <main style={{
        minHeight:"100vh", display:"flex", flexDirection:"column",
        alignItems:"center", padding:"2.5rem 1rem 5rem",
      }}>
        {/* header */}
        <header style={{textAlign:"center", marginBottom:"2.8rem"}}>
          <h1 style={{
            fontFamily:"'Space Mono',monospace",
            fontSize:"clamp(1.5rem,5vw,2.4rem)",
            letterSpacing:"-1px", color:"var(--g)",
          }}>⬡ Spotify Bridge</h1>
          <p style={{color:"var(--muted)", marginTop:".5rem", fontSize:".88rem"}}>
            Paste a Spotify URL or a search query — your Pi fetches it.
          </p>
        </header>

        {/* input card */}
        <div style={card}>
          <label style={lbl}>SPOTIFY LINK OR SEARCH QUERY</label>
          <div style={{display:"flex", gap:".6rem"}}>
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              placeholder="https://open.spotify.com/track/…  or  artist – song"
              style={{
                flex:1, background:"#161718", border:"1px solid var(--border)",
                borderRadius:"9px", color:"var(--text)",
                fontFamily:"'Space Mono',monospace", fontSize:".82rem",
                padding:".7rem 1rem", outline:"none",
              }}
            />
            <button onClick={submit} style={{
              background:"var(--g)", color:"#000",
              fontFamily:"'Space Mono',monospace", fontWeight:700,
              fontSize:".82rem", border:"none", borderRadius:"9px",
              padding:".7rem 1.2rem", cursor:"pointer", whiteSpace:"nowrap",
            }}>Request →</button>
          </div>
        </div>

        {/* queue card */}
        <div style={card}>
          <label style={lbl}>
            <span style={{
              display:"inline-block", width:8, height:8, background:"var(--g)",
              borderRadius:"50%", marginRight:6,
              animation:"blink 2s infinite",
            }}/>
            LIVE QUEUE
          </label>

          {sorted.length === 0 && (
            <p style={{color:"var(--muted)", fontSize:".85rem",
                       textAlign:"center", padding:"1.2rem 0"}}>
              No requests yet.
            </p>
          )}

          {sorted.map(r => (
            <div key={r.id} style={{
              borderBottom:"1px solid var(--border)",
              padding:".85rem 0",
              animation: r._new ? "flashIn 1.5s ease-out" : undefined,
            }}>
              <div style={{display:"flex", alignItems:"center", gap:".5rem", flexWrap:"wrap"}}>
                <Badge status={r.status} />
                {r.title && (
                  <span style={{fontSize:".9rem", fontWeight:500}}>{r.title}</span>
                )}
              </div>
              <div style={{
                fontFamily:"'Space Mono',monospace", fontSize:".7rem",
                color:"var(--muted)", wordBreak:"break-all", marginTop:".3rem",
              }}>{r.query}</div>

              {r.status === "ready" && r.audioUrl && (
                <audio controls src={r.audioUrl}
                  style={{width:"100%", marginTop:".45rem", accentColor:"var(--g)"}}
                />
              )}
              {r.status === "error" && r.error && (
                <div style={{color:"#ff6060", fontSize:".75rem", marginTop:".3rem",
                             fontStyle:"italic"}}>{r.error}</div>
              )}
            </div>
          ))}
        </div>
      </main>
    </>
  );
}

function Badge({ status }) {
  const styles = {
    pending:     { background:"#27230a", color:"#f5c518" },
    downloading: { background:"#0c1e2f", color:"#4ea8e9",
                   animation:"blink 1.4s infinite" },
    ready:       { background:"#0a2116", color:"#1DB954" },
    error:       { background:"#2b0d0d", color:"#ff6060" },
  };
  return (
    <span style={{
      fontFamily:"'Space Mono',monospace", fontSize:".65rem",
      padding:".18rem .5rem", borderRadius:"20px", textTransform:"uppercase",
      letterSpacing:".06em",
      ...(styles[status] ?? {}),
    }}>{status}</span>
  );
}

const card = {
  background:"var(--card)", border:"1px solid var(--border)",
  borderRadius:"14px", padding:"1.4rem 1.6rem",
  width:"100%", maxWidth:"580px", marginBottom:"1.4rem",
};
const lbl = {
  fontSize:".7rem", fontFamily:"'Space Mono',monospace",
  letterSpacing:".08em", color:"var(--muted)", display:"block", marginBottom:".55rem",
};