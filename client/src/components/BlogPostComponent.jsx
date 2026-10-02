import { getDay } from "../common/date";
import { Link } from "react-router-dom";
import { Heart, Eye } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "./ui/avatar";

const AuthorLine = ({ author, publishedAt }) => {
  const { fullName, profile_img, username } = author;
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
      <Avatar className="h-6 w-6">
        <AvatarImage src={profile_img} alt="" />
        <AvatarFallback className="text-xs">{fullName?.[0]}</AvatarFallback>
      </Avatar>
      <span className="truncate font-medium capitalize text-black/80">{fullName || username}</span>
      <span aria-hidden="true">·</span>
      <span className="flex-none">{getDay(publishedAt)}</span>
    </div>
  );
};

const Stats = ({ activity }) => (
  <span className="flex flex-none items-center gap-3 text-sm text-muted-foreground">
    <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {activity.total_likes}</span>
    {activity.total_reads != null && (
      <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {activity.total_reads}</span>
    )}
  </span>
);

const Tag = ({ children }) => (
  <span className="rounded-full bg-accent px-2.5 py-0.5 text-sm font-medium capitalize text-accent-foreground">{children}</span>
);

// variant "featured": large horizontal card (newest post on the home page)
// variant "card": vertical card with image on top (home grid)
// variant "row": compact list row (profile, search, related posts)
const BlogPostCard = ({ content, author, variant = "row" }) => {
  const { publishedAt, tags, title, desc, banner, activity, blog_id: id } = content;

  if (variant === "featured") {
    return (
      <Link to={`/blog/${id}`} className="group surface grid overflow-hidden transition-shadow hover:shadow-lift md:grid-cols-[1.15fr_1fr]">
        <div className="aspect-[16/10] overflow-hidden bg-secondary md:aspect-auto md:min-h-[320px]">
          <img src={banner} alt="" className="transition-transform duration-500 group-hover:scale-[1.03]" />
        </div>
        <div className="flex flex-col p-6 md:p-8">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold uppercase tracking-wider text-primary">Latest</span>
            {tags?.[0] && <Tag>{tags[0]}</Tag>}
          </div>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight text-black transition-colors group-hover:text-primary md:text-[34px]">{title}</h2>
          <p className="mt-3 line-clamp-3 font-gelasio text-xl leading-8 text-black/75">{desc}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-6">
            <AuthorLine author={author} publishedAt={publishedAt} />
            <Stats activity={activity} />
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "card") {
    return (
      <Link to={`/blog/${id}`} className="group surface flex h-full flex-col overflow-hidden transition-shadow hover:shadow-lift">
        <div className="aspect-[16/9] overflow-hidden bg-secondary">
          <img src={banner} alt="" loading="lazy" className="transition-transform duration-500 group-hover:scale-[1.04]" />
        </div>
        <div className="flex flex-1 flex-col p-5">
          {tags?.[0] && <div><Tag>{tags[0]}</Tag></div>}
          <h3 className="mt-3 line-clamp-2 font-display text-2xl font-bold leading-snug text-black transition-colors group-hover:text-primary">{title}</h3>
          <p className="mt-2 line-clamp-2 font-gelasio text-xl leading-7 text-black/70">{desc}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <AuthorLine author={author} publishedAt={publishedAt} />
            <Stats activity={activity} />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/blog/${id}`} className="group flex items-center gap-5 border-b border-border py-6">
      <div className="min-w-0 flex-1">
        <AuthorLine author={author} publishedAt={publishedAt} />
        <h3 className="mt-3 line-clamp-2 font-display text-2xl font-bold leading-snug text-black transition-colors group-hover:text-primary">{title}</h3>
        <p className="mt-2 line-clamp-2 font-gelasio text-xl leading-7 text-black/70 max-sm:hidden">{desc}</p>
        <div className="mt-4 flex items-center gap-3">
          {tags?.[0] && <Tag>{tags[0]}</Tag>}
          <Stats activity={activity} />
        </div>
      </div>
      <div className="h-24 w-24 flex-none overflow-hidden rounded-xl bg-secondary sm:h-28 sm:w-36">
        <img src={banner} alt="" loading="lazy" className="transition-transform duration-500 group-hover:scale-[1.05]" />
      </div>
    </Link>
  );
};

export default BlogPostCard;
