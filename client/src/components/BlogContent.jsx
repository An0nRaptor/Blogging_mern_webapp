import DOMPurify from "dompurify";

// Editor.js stores inline HTML (bold, links, code). Sanitise before rendering
// so a post can't inject scripts into readers' browsers.
const clean = html => ({ __html: DOMPurify.sanitize(html || "", { ALLOWED_TAGS: ["b", "strong", "i", "em", "u", "a", "code", "mark", "br", "span"], ALLOWED_ATTR: ["href", "target", "rel", "class"] }) });

const Img = ({ url, caption }) => (
  <figure className="my-10">
    <img src={url} alt={caption ? caption.replace(/<[^>]+>/g, "") : ""} loading="lazy" className="!h-auto" />
    {caption ? <figcaption dangerouslySetInnerHTML={clean(caption)} /> : null}
  </figure>
);

const Quote = ({ quote, caption }) => (
  <blockquote className="my-10 border-l-4 border-primary bg-accent/50 py-4 pl-6 pr-4">
    <p className="!my-0 !font-display !text-2xl !leading-snug !text-black" dangerouslySetInnerHTML={clean(quote)} />
    {caption ? <cite className="mt-2 block text-base not-italic text-primary" dangerouslySetInnerHTML={clean(caption)} /> : null}
  </blockquote>
);

const List = ({ style, items }) => {
  const Tag = style === "ordered" ? "ol" : "ul";
  return (
    <Tag className={style === "ordered" ? "list-decimal" : "list-disc"}>
      {items.map((item, i) => (
        // Newer Editor.js list versions store objects ({ content }), older ones strings.
        <li key={i} dangerouslySetInnerHTML={clean(typeof item === "string" ? item : item?.content)} />
      ))}
    </Tag>
  );
};

const Code = ({ code }) => (
  <pre className="my-8 overflow-x-auto rounded-xl bg-[#1e1b2e] p-5 text-sm leading-relaxed text-[#ece9f7]">
    <code className="!bg-transparent !p-0 font-mono">{code}</code>
  </pre>
);

// Only render embeds from well-known providers.
const EMBED_HOSTS = ["www.youtube.com", "youtube.com", "player.vimeo.com", "codepen.io", "www.instagram.com", "twitter.com", "platform.twitter.com"];
const Embed = ({ embed, caption, height }) => {
  let ok = false;
  try {
    ok = EMBED_HOSTS.includes(new URL(embed).hostname);
  } catch {
    ok = false;
  }
  if (!ok) return null;
  return (
    <figure className="my-10">
      <iframe src={embed} title={caption || "Embedded content"} className="aspect-video w-full rounded-xl" style={height ? { minHeight: height } : undefined} allowFullScreen loading="lazy" />
      {caption ? <figcaption dangerouslySetInnerHTML={clean(caption)} /> : null}
    </figure>
  );
};

const isBlank = html => !String(html || "").replace(/<[^>]+>|&nbsp;/g, "").trim();

const BlogContent = ({ block }) => {
  const { type, data = {} } = block;
  // Skip blocks the author left empty (e.g. an empty quote).
  if (["paragraph", "header", "quote"].includes(type) && isBlank(data.text)) return null;
  if (type === "list" && !(data.items || []).length) return null;

  if (type === "paragraph") return <p dangerouslySetInnerHTML={clean(data.text)} />;
  if (type === "header") {
    return data.level === 3 ? <h3 dangerouslySetInnerHTML={clean(data.text)} /> : <h2 dangerouslySetInnerHTML={clean(data.text)} />;
  }
  if (type === "image") return <Img url={data.file?.url} caption={data.caption} />;
  if (type === "quote") return <Quote quote={data.text} caption={data.caption} />;
  if (type === "list") return <List style={data.style} items={data.items || []} />;
  if (type === "code") return <Code code={data.code} />;
  if (type === "embed") return <Embed {...data} />;
  return null;
};

export default BlogContent;
