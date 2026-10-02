import { Link } from "react-router-dom";
import { getDay } from "../common/date";

// Numbered "Trending" list item.
const MinimalBlogPost = ({ blog, index }) => {
  const { title, blog_id: id, author: { personal_info: { fullName, username } }, publishedAt } = blog;

  return (
    <Link to={`/blog/${id}`} className="group flex gap-4 py-3">
      <span className="blog-index w-10 flex-none">{String(index + 1).padStart(2, "0")}</span>
      <div className="min-w-0">
        <h3 className="line-clamp-2 font-display text-xl font-bold leading-snug text-black transition-colors group-hover:text-primary">{title}</h3>
        <p className="mt-1 truncate text-sm text-muted-foreground">
          <span className="capitalize">{fullName || username}</span> · {getDay(publishedAt)}
        </p>
      </div>
    </Link>
  );
};

export default MinimalBlogPost;
