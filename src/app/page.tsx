"use client";

import { FormEvent, useState } from "react";
import TurnstileWidget from "@/components/TurnstileWidget";

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const siteKey =
    process.env.NODE_ENV === "production"
      ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""
      : "";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult("");

    const res = await fetch("/api/shorten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, turnstileToken }),
    });

    const data = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(data.error || "Failed");
      return;
    }

    setResult(data.shortUrl);
    setUrl("");
    setTurnstileToken("");
  }

  return (
    <main className="page-shell">
      <div className="card">
        <p className="eyebrow">Link shortener</p>
        <h1 className="title">Short links. Nothing extra.</h1>
        <p className="subtitle">
          Paste a URL, get a short one, and it stays live for 101 days before it expires.
        </p>

        <form onSubmit={onSubmit} className="form">
          <input
            type="url"
            required
            placeholder="https://example.com/very/long/url"
            className="field"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />

          <div className="turnstile-wrap">
            {siteKey ? (
              <TurnstileWidget
                siteKey={siteKey}
                onToken={setTurnstileToken}
                onClear={() => setTurnstileToken("")}
              />
            ) : null}
          </div>

          <button
            type="submit"
            disabled={loading || (siteKey ? !turnstileToken : false)}
            className="button"
          >
            {loading ? "Shortening..." : "Shorten"}
          </button>
        </form>

        {error ? <p className="notice">{error}</p> : null}
        {result ? (
          <p className="result">
            Short URL: {" "}
            <a href={result} target="_blank" rel="noreferrer">
              {result}
            </a>
          </p>
        ) : null}
      </div>
    </main>
  );
}
