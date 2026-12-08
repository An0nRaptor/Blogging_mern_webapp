import { useContext } from "react";
import { BlogContext } from "../pages/BlogPage";
import { Link } from "react-router-dom";
import { UserContext } from "../App";
import { toast } from "react-hot-toast";
import axios from "axios";
import { Heart, MessageCircle, Bookmark, Share2, Link2, PenLine } from "lucide-react";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "./ui/dropdown-menu";

const XIcon = props => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.8-6.3L6.4 22H3.3l7.3-8.3L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
  </svg>
);

const LinkedinIcon = props => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </svg>
);

const IconButton = ({ active, activeClass, label, children, ...props }) => (
  <button
    aria-label={label}
    title={label}
    className={"flex h-10 items-center gap-1.5 rounded-full px-3 text-base transition-colors " + (active ? activeClass : "text-muted-foreground hover:bg-secondary hover:text-black")}
    {...props}>
    {children}
  </button>
);

const BlogInteraction = () => {
  let { blog, blog: { _id, title, blog_id, activity, activity: { total_likes, total_comments }, author: { personal_info: { username: author_username } } },
    setBlog, likedByUser, setLikedByUser, setCommentsWrapper, bookmarked, setBookmarked } = useContext(BlogContext);

  let { userAuth: { username, access_token } } = useContext(UserContext);

  const handleLikeFunc = () => {
    if (access_token) {
      setLikedByUser((preValue) => !preValue);
      !likedByUser ? total_likes++ : total_likes--;
      setBlog({ ...blog, activity: { ...activity, total_likes } });

      axios.post(import.meta.env.VITE_HOST + '/like-blog', { _id, likedByUser }, {
        headers: { 'Authorization': `Bearer ${access_token}` }
      }).catch(err => {
        console.log(err);
      });
    } else {
      toast.error("Please sign in to like this story.");
    }
  };

  const handleBookmark = () => {
    if (!access_token) return toast.error("Sign in to save stories to your reading list.");
    setBookmarked(b => !b);
    axios.post(import.meta.env.VITE_HOST + '/bookmark-blog', { blog_id }, {
      headers: { 'Authorization': `Bearer ${access_token}` }
    }).then(({ data }) => {
      setBookmarked(data.bookmarked);
      toast.success(data.bookmarked ? "Saved to your reading list" : "Removed from your reading list");
    }).catch(err => {
      setBookmarked(b => !b);
      toast.error(err.response?.data?.error || "Couldn't save. Please try again.");
    });
  };

  const url = typeof window !== "undefined" ? window.location.href.split("#")[0] : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  const nativeShare = () => navigator.share?.({ title, url }).catch(() => {});

  return (
    <div className="flex items-center justify-between gap-4 border-y border-border py-2">
      <div className="flex items-center gap-1">
        <IconButton onClick={handleLikeFunc} active={likedByUser} activeClass="bg-red/10 text-red" label={likedByUser ? "Unlike" : "Like"} aria-pressed={likedByUser}>
          <Heart className="h-[18px] w-[18px]" fill={likedByUser ? "currentColor" : "none"} />
          <span>{total_likes}</span>
        </IconButton>
        <IconButton onClick={() => setCommentsWrapper(preVal => !preVal)} label="Comments">
          <MessageCircle className="h-[18px] w-[18px]" />
          <span>{total_comments}</span>
        </IconButton>
      </div>

      <div className="flex items-center gap-1">
        {username == author_username ? (
          <Link to={`/editor/${blog_id}`} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-base text-muted-foreground transition-colors hover:bg-secondary hover:text-black">
            <PenLine className="h-4 w-4" /> Edit
          </Link>
        ) : null}
        <IconButton onClick={handleBookmark} active={bookmarked} activeClass="text-primary" label={bookmarked ? "Remove from reading list" : "Save to reading list"} aria-pressed={bookmarked}>
          <Bookmark className="h-[18px] w-[18px]" fill={bookmarked ? "currentColor" : "none"} />
        </IconButton>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button aria-label="Share" title="Share" className="flex h-10 items-center rounded-full px-3 text-muted-foreground transition-colors hover:bg-secondary hover:text-black">
              <Share2 className="h-[18px] w-[18px]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="min-w-[12rem]">
            <DropdownMenuItem onClick={copyLink}><Link2 className="h-4 w-4" /> Copy link</DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><LinkedinIcon className="h-4 w-4" /> Share on LinkedIn</a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><XIcon className="h-4 w-4" /> Share on X</a>
            </DropdownMenuItem>
            {typeof navigator !== "undefined" && navigator.share ? (
              <DropdownMenuItem onClick={nativeShare}><Share2 className="h-4 w-4" /> More options…</DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default BlogInteraction;
