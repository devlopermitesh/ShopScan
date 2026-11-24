import type { RedirectDecision } from "./redirect";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function statusContent(decision: Exclude<RedirectDecision, { kind: "REDIRECT" }>): {
  status: number;
  title: string;
  message: string;
} {
  switch (decision.kind) {
    case "NOT_FOUND":
      return {
        status: 404,
        title: "Link not found",
        message: "This QR code was not found. Please ask the store for a current code.",
      };
    case "UNSAFE_DESTINATION":
      return {
        status: 502,
        title: "Destination unavailable",
        message: "The destination did not pass safety checks, so it was not opened.",
      };
    case "UNAVAILABLE":
      return {
        status: 503,
        title: "Link temporarily unavailable",
        message: "The link service could not be reached. Please try again shortly.",
      };
    case "INACTIVE":
      if (decision.reason === "PAUSED") {
        return {
          status: 410,
          title: "Link paused",
          message: "This destination is temporarily paused. Please ask the store for another code.",
        };
      }
      if (decision.reason === "ARCHIVED") {
        return {
          status: 410,
          title: "Link retired",
          message: "This destination has been retired. Please ask the store for a current code.",
        };
      }
      return {
        status: 410,
        title: "Store unavailable",
        message: "This store is not currently available. Please try again later.",
      };
  }
}

/** Tiny dependency-free public status page; no tenant or scanner data is embedded. */
export function redirectStatusResponse(
  slug: string,
  decision: Exclude<RedirectDecision, { kind: "REDIRECT" }>,
): Response {
  const { status, title, message } = statusContent(decision);
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${escapeHtml(title)} · StoreScan</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fafaf9;color:#18181b;font-family:Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;padding:24px}
  main{max-width:440px;background:#fff;border:1px solid #e7e5e4;border-radius:16px;padding:32px;box-shadow:0 8px 24px rgba(24,24,27,.06)}
  p{color:#645d58;line-height:1.6}
  code{display:block;margin-top:20px;padding:10px 12px;border-radius:10px;background:#fafaf9;color:#645d58;font-size:12px;overflow-wrap:anywhere}
  strong{color:#f2643b}
  .privacy{margin-top:18px;font-size:12px;line-height:1.5}
  .privacy a{color:#f2643b;text-decoration:underline}
</style>
</head>
<body>
<main>
  <strong>StoreScan</strong>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(message)}</p>
  <code>${escapeHtml(slug)}</code>
  <p class="privacy">Scan details stay minimal. <a href="/privacy">Privacy draft</a></p>
</main>
</body>
</html>`;

  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "referrer-policy": "no-referrer",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src 'none'",
    },
  });
}
