import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { useState } from "react";
import AnimationWrapper from "../common/PageAnimation";
import Loader from '../components/loader.component';
import { getFullDay } from '../common/date';
import BlogInteraction from "../components/BlogInteraction";
import BlogPostCard from "../components/BlogPostComponent";
import BlogContent, { headingId } from "../components/BlogContent";
import CommentsContainer, { fetchComments } from "../components/CommentsComponent";
import FollowButton from "../components/FollowButton";
import { ReadingProgress, TableOfContents } from "../components/ReadingAids";
import { UserContext } from "../App";
import { useDocumentTitle, titleCase, plural } from "../common/theme";

export const blogStructure = {
  title: "",
  desc: "",
  content: [],
  author: { personal_info: {} },
  banner: "",
  publishedAt: ""
};

export const BlogContext = createContext({});

const stripTags = html => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ");

// ~225 words per minute across text blocks (paragraphs, headings, lists, quotes, code).
const readMinutes = blocks => {
  const text = (blocks || []).map(b => [b.data?.text, b.data?.code, ...(b.data?.items || []).map(it => (typeof it === "string" ? it : it?.content))].join(" ")).join(" ");
  const words = stripTags(text).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 225));
};

const BlogPage = () => {
  let { blog_id } = useParams();

  const [blog, setBlog] = useState(blogStructure);
  const [similarBlogs, setSimilarBlogs] = useState(null);
  const [authorBlogs, setAuthorBlogs] = useState(null);
  const [authorProfile, setAuthorProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [likedByUser, setLikedByUser] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [commentsWrapper, setCommentsWrapper] = useState(false);
  const [totalParentCommentsLoaded, setTotalParentCommentsLoaded] = useState(0);
  const articleRef = useRef(null);

  const { userAuth: { access_token } } = useContext(UserContext);

  let { title, content, banner, author: { personal_info: { fullName, username: author_username, profile_img } }, publishedAt } = blog;

  useDocumentTitle(title);

  const fetchBlog = () => {
    axios.post(import.meta.env.VITE_HOST + '/get-blog', { blog_id })
      .then(async ({ data: { blog } }) => {
        blog.comments = await fetchComments({ blog_id: blog._id, setParentCommentCountFunc: setTotalParentCommentsLoaded });
        setBlog(blog);

        axios.post(import.meta.env.VITE_HOST + '/search-blog', { tag: blog.tags[0], limit: 6, eliminate_blog: blog_id })
          .then(({ data }) => setSimilarBlogs(data.blogs))
          .catch(err => console.log(err));

        axios.post(import.meta.env.VITE_HOST + '/search-blog', { author: blog.author._id, limit: 4 })
          .then(({ data }) => setAuthorBlogs(data.blogs.filter(b => b.blog_id !== blog.blog_id).slice(0, 3)))
          .catch(err => console.log(err));

        axios.post(import.meta.env.VITE_HOST + '/get-profile', { username: blog.author.personal_info.username })
          .then(({ data }) => setAuthorProfile(data))
          .catch(err => console.log(err));

        setLoading(false);
      }).catch(err => {
        console.log(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    resetStates();
    fetchBlog();
  }, [blog_id]);

  // Liked / saved state for the signed-in reader (shared by both interaction bars).
  useEffect(() => {
    if (!access_token || !blog._id) return;
    const headers = { headers: { 'Authorization': `Bearer ${access_token}` } };
    axios.post(import.meta.env.VITE_HOST + "/isliked-by-user", { _id: blog._id }, headers)
      .then(({ data: { result } }) => setLikedByUser(Boolean(result)))
      .catch(err => console.log(err));
    axios.post(import.meta.env.VITE_HOST + "/bookmark-status", { blog_id: blog.blog_id }, headers)
      .then(({ data }) => setBookmarked(data.bookmarked))
      .catch(err => console.log(err));
  }, [access_token, blog._id]);

  const resetStates = () => {
    setBlog(blogStructure);
    setSimilarBlogs(null);
    setAuthorBlogs(null);
    setAuthorProfile(null);
    setLoading(true);
    setLikedByUser(false);
    setBookmarked(false);
    setCommentsWrapper(false);
    setTotalParentCommentsLoaded(0);
  };

  const blocks = content?.[0]?.blocks || [];
  const headings = useMemo(
    () => blocks.map((b, i) => (b.type === "header" && stripTags(b.data?.text).trim() ? { id: headingId(b.data.text, i), text: stripTags(b.data.text).trim(), level: b.data.level === 3 ? 3 : 2 } : null)).filter(Boolean),
    [blocks]
  );

  if (!loading && !blog?.content?.[0]) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="font-display text-5xl font-semibold">Story not found</h1>
        <p className="mt-3 text-xl text-muted-foreground">It may have been removed, or the link is incorrect.</p>
        <Link to="/" className="btn-dark mt-8">Back to home</Link>
      </div>
    );
  }

  // Similar posts, minus any already shown under "More from".
  const shownIds = new Set((authorBlogs || []).map(b => b.blog_id));
  const related = (similarBlogs || []).filter(b => !shownIds.has(b.blog_id)).slice(0, 3);

  return (
    <AnimationWrapper>
      {loading ? <Loader /> :

        <BlogContext.Provider value={{ blog, setBlog, likedByUser, setLikedByUser, bookmarked, setBookmarked, commentsWrapper, setCommentsWrapper, totalParentCommentsLoaded, setTotalParentCommentsLoaded }}>

          <CommentsContainer />
          <ReadingProgress targetRef={articleRef} />

          <article ref={articleRef} className="pb-10">
            <header className="container-page max-w-[780px] pt-12 text-center md:pt-16">
              {blog.tags?.[0] && (
                <Link to={`/?topic=${encodeURIComponent(blog.tags[0])}`} className="text-sm font-semibold uppercase tracking-[0.18em] text-primary hover:underline">{blog.tags[0]}</Link>
              )}
              <h1 className="mt-4 font-display text-[2.6rem] font-semibold leading-[1.08] tracking-tight text-black md:text-[3.6rem]">{title}</h1>
              {blog.desc && <p className="mx-auto mt-5 max-w-[640px] font-gelasio text-2xl leading-9 text-black/70 md:text-[1.45rem]">{blog.desc}</p>}

              <div className="mt-8 flex items-center justify-center gap-3">
                <Link to={`/user/${author_username}`} className="flex-none">
                  <img src={profile_img} alt="" className="!h-11 !w-11 rounded-full" />
                </Link>
                <div className="min-w-0 text-left">
                  <Link to={`/user/${author_username}`} className="block truncate text-xl font-semibold capitalize text-black hover:text-primary">{fullName}</Link>
                  <p className="text-base text-muted-foreground">
                    <time dateTime={publishedAt}>{getFullDay(publishedAt)}</time> · {readMinutes(blocks)} min read
                  </p>
                </div>
              </div>
            </header>

            <div className="container-page mt-10 max-w-[1100px]">
              <img src={banner} alt="" className="!h-auto aspect-[16/9] rounded-2xl" />
            </div>

            <div className="container-page mt-10 grid max-w-[1100px] gap-10 xl:grid-cols-[1fr_680px_1fr]">
              <div className="max-xl:hidden" />
              <div className="min-w-0">
                <BlogInteraction />
                <div className="prose-blog mt-8">
                  {blocks.map((block, i) => <BlogContent key={i} block={block} index={i} />)}
                </div>

                {blog.tags?.length ? (
                  <div className="mt-12 flex flex-wrap gap-2">
                    {blog.tags.map(tag => (
                      <Link key={tag} to={`/?topic=${encodeURIComponent(tag)}`} className="rounded-full bg-secondary px-3.5 py-1.5 text-base capitalize text-black/80 transition-colors hover:bg-accent hover:text-accent-foreground">{tag}</Link>
                    ))}
                  </div>
                ) : null}

                <div className="mt-8">
                  <BlogInteraction />
                </div>

                {/* About the author */}
                <div className="mt-12 flex flex-col gap-5 rounded-2xl bg-secondary/70 p-6 sm:flex-row sm:items-start md:p-8">
                  <Link to={`/user/${author_username}`} className="flex-none">
                    <img src={profile_img} alt="" className="!h-16 !w-16 rounded-full" />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">Written by</p>
                    <Link to={`/user/${author_username}`} className="mt-1 block font-display text-3xl font-semibold capitalize text-black hover:text-primary">{fullName}</Link>
                    <p className="mt-1 text-base text-muted-foreground">
                      {plural(authorProfile?.account_info?.total_followers, "follower")} · {plural(authorProfile?.account_info?.total_posts, "story", "stories")}
                    </p>
                    {authorProfile?.personal_info?.bio ? <p className="mt-3 font-gelasio text-xl leading-8 text-black/80">{authorProfile.personal_info.bio}</p> : null}
                  </div>
                  <FollowButton
                    username={author_username}
                    onChange={n => setAuthorProfile(p => (p ? { ...p, account_info: { ...p.account_info, total_followers: n } } : p))}
                  />
                </div>
              </div>

              {headings.length >= 2 ? (
                <aside className="max-xl:hidden">
                  <div className="sticky top-[104px]">
                    <TableOfContents headings={headings} />
                  </div>
                </aside>
              ) : <div className="max-xl:hidden" />}
            </div>
          </article>

          {authorBlogs?.length ? (
            <section className="!px-0 border-t border-border py-14">
              <div className="container-page">
                <h2 className="font-display text-3xl font-semibold tracking-tight">More from {titleCase(fullName)}</h2>
                <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {authorBlogs.map((b, i) => (
                    <AnimationWrapper key={b.blog_id} transition={{ duration: 0.5, delay: i * 0.06 }}>
                      <BlogPostCard variant="card" content={b} author={b.author.personal_info} />
                    </AnimationWrapper>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {related.length ? (
            <section className="!px-0 border-t border-border bg-secondary/40 py-14">
              <div className="container-page">
                <h2 className="font-display text-3xl font-semibold tracking-tight">More like this</h2>
                <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {related.map((b, i) => (
                    <AnimationWrapper key={b.blog_id} transition={{ duration: 0.5, delay: i * 0.06 }}>
                      <BlogPostCard variant="card" content={b} author={b.author.personal_info} />
                    </AnimationWrapper>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

        </BlogContext.Provider>
      }
    </AnimationWrapper>
  );
};

export default BlogPage;
