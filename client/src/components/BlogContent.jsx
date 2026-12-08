import DOMPurify from "dompurify";
import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "react-hot-toast";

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
  <blockquote className="my-12 border-l-2 border-primary py-1 pl-6 md:pl-8">
    <p className="!my-0 !font-display !text-[1.9rem] !italic !leading-snug !text-black md:!text-[2.1rem]" dangerouslySetInnerHTML={clean(quote)} />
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

// Highlighted lazily: the plain code shows first, colours arrive a moment later.
const Code = ({ code = "" }) => {
  const [hl, setHl] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    import("../common/highlight").then(({ highlight }) => live && setHl(highlight(code)));
    return () => { live = false; };
  }, [code]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy. Select the code and copy it manually.");
    }
  };

  return (
    <div className="code-block group relative my-8 overflow-hidden rounded-xl">
      <div className="flex items-center justify-between border-b border-[#ffffff14] px-4 py-2 text-[13px] text-[#9aa4ae]">
        <span className="font-mono uppercase tracking-wider">{hl?.language || "code"}</span>
        <button onClick={copy} className="flex items-center gap-1.5 rounded-md px-2 py-1 transition-colors hover:bg-[#ffffff14] hover:text-[#ffffff]" aria-label="Copy code">
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 text-[14px] leading-relaxed">
        {hl ? (
          <code className="!bg-transparent !p-0 font-mono !text-[14px]" dangerouslySetInnerHTML={{ __html: hl.html }} />
        ) : (
          <code className="!bg-transparent !p-0 font-mono !text-[14px]">{code}</code>
        )}
      </pre>
    </div>
  );
};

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

// Anchor ids for headings, used by the table of contents.
export const headingId = (text, i) =>
  "h-" + i + "-" + String(text || "").replace(/<[^>]+>/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

const BlogContent = ({ block, index }) => {
  const { type, data = {} } = block;
  // Skip blocks the author left empty (e.g. an empty quote).
  if (["paragraph", "header", "quote"].includes(type) && isBlank(data.text)) return null;
  if (type === "list" && !(data.items || []).length) return null;

  if (type === "paragraph") return <p dangerouslySetInnerHTML={clean(data.text)} />;
  if (type === "header") {
    const id = headingId(data.text, index);
    return data.level === 3 ? <h3 id={id} dangerouslySetInnerHTML={clean(data.text)} /> : <h2 id={id} dangerouslySetInnerHTML={clean(data.text)} />;
  }
  if (type === "image") return <Img url={data.file?.url} caption={data.caption} />;
  if (type === "quote") return <Quote quote={data.text} caption={data.caption} />;
  if (type === "list") return <List style={data.style} items={data.items || []} />;
  if (type === "code") return <Code code={data.code} />;
  if (type === "embed") return <Embed {...data} />;
  return null;
};

export default BlogContent;
