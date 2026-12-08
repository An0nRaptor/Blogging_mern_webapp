import { Link } from "react-router-dom";
import { getDay } from "../common/date";

// Numbered "Trending" list item.
const MinimalBlogPost = ({ blog, index }) => {
  const { title, blog_id: id, author: { personal_info: { fullName, username } }, publishedAt } = blog;

  return (
    <Link to={`/blog/${id}`} className="group flex gap-4 py-3">
      <span className="blog-index w-12 flex-none pt-0.5">{String(index + 1).padStart(2, "0")}</span>
      <div className="min-w-0">
        <h3 className="line-clamp-2 font-display text-2xl font-semibold leading-snug tracking-tight text-black decoration-primary/40 underline-offset-4 group-hover:underline">{title}</h3>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          <span className="capitalize">{fullName || username}</span> · {getDay(publishedAt)}
        </p>
      </div>
    </Link>
  );
};

export default MinimalBlogPost;
