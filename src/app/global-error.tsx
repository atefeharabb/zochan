"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Segoe UI, Arial, sans-serif", background: "#0f172a", color: "#e2e8f0" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          }}
        >
          <div style={{ maxWidth: 480, textAlign: "center" }}>
            <p style={{ fontSize: 11, letterSpacing: "0.3em", color: "#fb923c", textTransform: "uppercase" }}>
              Zouchan Copper Industries
            </p>
            <h1 style={{ fontSize: 28, margin: "16px 0 8px" }}>Server error</h1>
            <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>
              The application could not complete this request. Please retry, or contact the site administrator if the
              problem persists.
            </p>
            {error.digest ? <p style={{ color: "#64748b", fontSize: 12 }}>ref: {error.digest}</p> : null}
            <button
              type="button"
              onClick={reset}
              style={{
                marginTop: 20,
                padding: "10px 18px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.25)",
                background: "transparent",
                color: "#fff",
                cursor: "pointer",
                fontSize: 14,
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
