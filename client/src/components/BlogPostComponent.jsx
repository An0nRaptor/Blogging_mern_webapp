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
  <span className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">{children}</span>
);

// Rough read time from the description length isn't reliable, so cards show
// the date and stats only; the post page shows the real read time.

// variant "featured": the lead story at the top of the home page
// variant "card": vertical card with image on top (related posts)
// variant "row": editorial list row with a thumbnail on the right
const BlogPostCard = ({ content, author, variant = "row" }) => {
  const { publishedAt, tags, title, desc, banner, activity, blog_id: id } = content;

  if (variant === "featured") {
    return (
      <Link to={`/blog/${id}`} className="group grid gap-6 md:grid-cols-12 md:gap-10">
        <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-secondary md:col-span-7">
          <img src={banner} alt="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
        </div>
        <div className="flex flex-col justify-center md:col-span-5">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-primary px-2.5 py-0.5 text-sm font-semibold uppercase tracking-wider text-primary-foreground">Featured</span>
            {tags?.[0] && <Tag>{tags[0]}</Tag>}
          </div>
          <h2 className="mt-4 font-display text-[2.1rem] font-semibold leading-[1.1] tracking-tight text-black decoration-primary/40 decoration-2 underline-offset-[6px] group-hover:underline md:text-[2.8rem]">{title}</h2>
          <p className="mt-4 line-clamp-3 font-gelasio text-2xl leading-8 text-black/70">{desc}</p>
          <div className="mt-6 flex items-center justify-between gap-3">
            <AuthorLine author={author} publishedAt={publishedAt} />
            <Stats activity={activity} />
          </div>
        </div>
      </Link>
    );
  }

  if (variant === "card") {
    return (
      <Link to={`/blog/${id}`} className="group flex h-full flex-col">
        <div className="aspect-[3/2] overflow-hidden rounded-xl bg-secondary">
          <img src={banner} alt="" loading="lazy" className="transition-transform duration-700 group-hover:scale-[1.04]" />
        </div>
        <div className="flex flex-1 flex-col pt-4">
          {tags?.[0] && <div><Tag>{tags[0]}</Tag></div>}
          <h3 className="mt-2 line-clamp-2 font-display text-[1.6rem] font-semibold leading-snug tracking-tight text-black decoration-primary/40 underline-offset-4 group-hover:underline">{title}</h3>
          <p className="mt-2 line-clamp-2 font-gelasio text-xl leading-7 text-black/70">{desc}</p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4">
            <AuthorLine author={author} publishedAt={publishedAt} />
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/blog/${id}`} className="group flex items-start gap-5 border-b border-border py-7 first:pt-2 sm:gap-8">
      <div className="min-w-0 flex-1">
        <AuthorLine author={author} publishedAt={publishedAt} />
        <h3 className="mt-2.5 line-clamp-2 font-display text-[1.6rem] font-semibold leading-snug tracking-tight text-black decoration-primary/40 underline-offset-4 group-hover:underline sm:text-[1.75rem]">{title}</h3>
        <p className="mt-2 line-clamp-2 font-gelasio text-xl leading-7 text-black/70 max-sm:hidden">{desc}</p>
        <div className="mt-3 flex items-center gap-4">
          {tags?.[0] && <Tag>{tags[0]}</Tag>}
          <Stats activity={activity} />
        </div>
      </div>
      <div className="aspect-[4/3] w-24 flex-none overflow-hidden rounded-lg bg-secondary sm:w-40">
        <img src={banner} alt="" loading="lazy" className="transition-transform duration-700 group-hover:scale-[1.05]" />
      </div>
    </Link>
  );
};

export default BlogPostCard;
