// Link previews for posts. Crawlers (LinkedIn, WhatsApp, X, Slack...) don't run
// JavaScript, so they'd only see the site's default tags. For those user agents
// this adds the post's own title, description and banner to the HTML.
// Everyone else is passed straight through.

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|facebot|linkedin|whatsapp|telegram|slack|discord|twitter|embedly|pinterest|skype|vkshare|redditbot|applebot|google|bing|preview/i;

const attr = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const text = s => String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

export const buildTags = (meta, pageUrl) => {
  const title = text(meta.title);
  const desc = text(meta.desc).slice(0, 200);
  const tags = [
    `<title>${attr(title)} · Blogspace</title>`,
    `<meta name="description" content="${attr(desc)}" />`,
    `<link rel="canonical" href="${attr(pageUrl)}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:url" content="${attr(pageUrl)}" />`,
    `<meta property="og:title" content="${attr(title)}" />`,
    `<meta property="og:description" content="${attr(desc)}" />`,
    meta.banner ? `<meta property="og:image" content="${attr(meta.banner)}" />` : "",
    meta.author ? `<meta name="author" content="${attr(meta.author)}" />` : "",
    meta.publishedAt ? `<meta property="article:published_time" content="${attr(new Date(meta.publishedAt).toISOString())}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${attr(title)}" />`,
    `<meta name="twitter:description" content="${attr(desc)}" />`,
    meta.banner ? `<meta name="twitter:image" content="${attr(meta.banner)}" />` : ""
  ];
  return tags.filter(Boolean).join("\n    ");
};

// Drops the default tags that the post's own tags replace.
export const injectTags = (html, tags) =>
  html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+(name="description"|property="og:(type|title|description|image)"|name="twitter:card")[^>]*>\s*/gi, "")
    .replace("</head>", `    ${tags}\n  </head>`);

export default async (request, context) => {
  if (!BOTS.test(request.headers.get("user-agent") || "")) return;

  const url = new URL(request.url);
  const id = url.pathname.replace(/^\/blog\//, "").split("/")[0];
  if (!id) return;

  const [page, meta] = await Promise.all([
    context.next(),
    fetch(new URL(`/api/blog-meta/${id}`, url.origin))
      .then(r => (r.ok ? r.json() : null))
      .catch(() => null)
  ]);
  if (!meta || !(page.headers.get("content-type") || "").includes("text/html")) return page;

  const html = injectTags(await page.text(), buildTags(meta, url.origin + url.pathname));
  const headers = new Headers(page.headers);
  headers.delete("content-length");
  headers.set("cache-control", "public, max-age=300");
  return new Response(html, { status: page.status, headers });
};

export const config = { path: "/blog/*" };
