import axios from "axios";
import { Link, useSearchParams } from "react-router-dom";
import AnimationWrapper from "../common/PageAnimation";
import InPageNavigation from "../components/InPageNavigation";
import { useContext, useEffect, useState } from "react";
import Loader from "../components/loader.component";
import BlogPostCard from "../components/BlogPostComponent";
import MinimalBlogPost from "../components/NoBannerBlogPosts";
import { activeTabRef } from "../components/InPageNavigation";
import NoDataMessage from "../components/NoDataComponent";
import { filterPaginationData } from "../common/FilterPaginationData";
import LoadMoreDataBtn from "../components/LoadMoreDataBtn";
import { Badge } from "../components/ui/badge";
import { TrendingUp, PenLine } from "lucide-react";
import { UserContext } from "../App";
import { useDocumentTitle } from "../common/theme";

// Used until /popular-tags answers (or if it fails).
const FALLBACK_TOPICS = ["programming", "frontend", "tech", "travel", "nature", "film"];

const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const HomePage = () => {
  let [blogs, setBlogs] = useState(null);
  let [trendingBlogs, setTrendingBlogs] = useState(null);
  let [topics, setTopics] = useState(FALLBACK_TOPICS);
  // "home" (latest), "following", or a topic name. Tag links use /?topic=name.
  const [searchParams, setSearchParams] = useSearchParams();
  const topicParam = (searchParams.get("topic") || "").toLowerCase();
  let [pageState, setPageState] = useState(topicParam || "home");

  const { userAuth: { access_token } } = useContext(UserContext);

  useDocumentTitle(pageState === "home" ? "" : pageState === "following" ? "Following" : `#${pageState}`);

  const fetchLatestBlogs = ({ page = 1 }) => {
    axios.post(import.meta.env.VITE_HOST + "/latest-blogs", { page })
      .then(async ({ data }) => {
        let formattedData = await filterPaginationData({
          state: blogs,
          data: data.blogs,
          page,
          countRoute: "/all-latest-blogs-count"
        });
        setBlogs(formattedData);
      }).catch((err) => console.log(err.message));
  };

  const fetchFollowingBlogs = ({ page = 1 }) => {
    axios.post(import.meta.env.VITE_HOST + "/following-blogs", { page }, {
      headers: { 'Authorization': `Bearer ${access_token}` }
    })
      .then(async ({ data }) => {
        let formattedData = await filterPaginationData({
          state: blogs,
          data: data.blogs,
          page,
          countRoute: "/following-blogs-count",
          user: access_token
        });
        setBlogs(formattedData);
      }).catch((err) => console.log(err.message));
  };

  const fetchTrendingBlogs = () => {
    axios.get(import.meta.env.VITE_HOST + "/trending-blogs")
      .then(({ data }) => {
        setTrendingBlogs(data.blogs);
      })
      .catch((err) => console.log(err));
  };

  const fetchTopics = () => {
    axios.get(import.meta.env.VITE_HOST + "/popular-tags")
      .then(({ data }) => {
        if (data.tags?.length) setTopics(data.tags);
      })
      .catch((err) => console.log(err));
  };

  const fetchBlogsbyCategory = ({ page = 1 }) => {
    axios.post(import.meta.env.VITE_HOST + "/search-blog", { tag: pageState, page })
      .then(async ({ data }) => {
        let formattedData = await filterPaginationData({
          state: blogs,
          data: data.blogs,
          page,
          countRoute: "/search-blogs-count",
          data_to_send: { tag: pageState }
        });
        setBlogs(formattedData);
      }).catch((err) => {
        console.log(err);
      });
  };

  const changeFeed = (next) => {
    const target = pageState === next && next !== "home" ? "home" : next;
    setBlogs(null);
    setPageState(target);
    if (searchParams.has("topic") || !["home", "following"].includes(target)) {
      setSearchParams(["home", "following"].includes(target) ? {} : { topic: target }, { replace: true });
    }
    document.getElementById("stories")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Following a tag link while already on the home page.
  useEffect(() => {
    if (topicParam && topicParam !== pageState) {
      setBlogs(null);
      setPageState(topicParam);
    }
  }, [topicParam]);

  useEffect(() => {
    activeTabRef.current.click();

    if (pageState == "home") {
      fetchLatestBlogs({ page: 1 });
    } else if (pageState == "following") {
      if (access_token) fetchFollowingBlogs({ page: 1 });
    } else {
      fetchBlogsbyCategory({ page: 1 });
    }

    if (!trendingBlogs) {
      fetchTrendingBlogs();
      fetchTopics();
    }
  }, [pageState, access_token]);

  // Signing out while on "Following" returns to the latest stories.
  useEffect(() => {
    if (access_token === null && pageState === "following") changeFeed("home");
  }, [access_token]);

  const isHome = pageState === "home";
  const isFeed = isHome || pageState === "following";
  const results = blogs?.results || [];
  const featured = isHome && results.length ? results[0] : null;
  const listPosts = featured ? results.slice(1) : results;
  const fetchMore = isHome ? fetchLatestBlogs : pageState === "following" ? fetchFollowingBlogs : fetchBlogsbyCategory;

  const sidebar = (
    <div className="flex flex-col gap-10">
      <div>
        <h2 className="flex items-center gap-2 border-b border-black pb-3 text-sm font-semibold uppercase tracking-[0.16em] text-black">
          Trending <TrendingUp className="h-4 w-4 text-primary" />
        </h2>
        <div className="mt-1 divide-y divide-border">
          {trendingBlogs == null ? <Loader /> : trendingBlogs.length ? trendingBlogs.map((blog, i) => (
            <MinimalBlogPost key={i} blog={blog} index={i} />
          )) : <NoDataMessage message="No trending blogs" />}
        </div>
      </div>
      <div>
        <h2 className="border-b border-black pb-3 text-sm font-semibold uppercase tracking-[0.16em] text-black">Explore topics</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <button key={topic} onClick={() => changeFeed(topic)} aria-pressed={pageState == topic}>
              <Badge variant={pageState == topic ? "active" : "default"} className="cursor-pointer px-3.5 py-1.5 text-base">
                {topic}
              </Badge>
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-2xl bg-secondary p-6">
        <p className="font-display text-2xl font-semibold leading-snug text-black">Have a story to tell?</p>
        <p className="mt-2 text-base text-muted-foreground">Write with headings, images, code and quotes. Save drafts and publish when you're ready.</p>
        <Link to="/editor" className="mt-4 inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-base font-medium text-white transition-opacity hover:opacity-85">
          <PenLine className="h-4 w-4" /> Start writing
        </Link>
      </div>
    </div>
  );

  return (
    <AnimationWrapper>
      {isHome && (
        <div className="container-page pt-8 md:pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-black pb-3">
            <p className="font-display text-xl italic text-black/70">Stories worth your time</p>
            <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted-foreground">{today}</p>
          </div>
          <div className="py-8 md:py-10">
            {blogs == null ? <Loader /> : featured ? (
              <AnimationWrapper transition={{ duration: 0.5 }}>
                <BlogPostCard variant="featured" content={featured} author={featured.author.personal_info} />
              </AnimationWrapper>
            ) : null}
          </div>
        </div>
      )}

      <div id="stories" className={"container-page scroll-mt-24 pb-14 " + (isHome ? "pt-2" : "pt-10")}>
        <div className="flex gap-14">
          <div className="min-w-0 flex-1">
            {!isFeed && (
              <div className="mb-6 flex items-center justify-between border-b border-black pb-3">
                <h1 className="font-display text-4xl font-semibold capitalize tracking-tight">#{pageState}</h1>
                <button onClick={() => changeFeed("home")} className="text-base font-medium text-primary hover:underline">All stories</button>
              </div>
            )}

            {isFeed && access_token ? (
              <div role="tablist" aria-label="Feed" className="mb-4 flex gap-1 border-b border-border pb-4">
                {[["home", "Latest"], ["following", "Following"]].map(([key, label]) => (
                  <button
                    key={key}
                    role="tab"
                    aria-selected={pageState === key}
                    onClick={() => pageState !== key && changeFeed(key)}
                    className={"rounded-full px-4 py-1.5 text-base font-medium transition-colors " + (pageState === key ? "bg-black text-white" : "text-muted-foreground hover:bg-secondary hover:text-black")}>
                    {label}
                  </button>
                ))}
              </div>
            ) : null}

            <InPageNavigation routes={[isHome ? "latest stories" : pageState === "following" ? "following" : pageState, "trending"]} defaultHidden={["trending"]} hideFrom="lg" barClassName={isFeed && access_token ? "lg:hidden" : ""}>
              <>
                {blogs == null ? (
                  pageState === "following" && !access_token ? <NoDataMessage message="Sign in to see stories from writers you follow" /> : <Loader />
                ) : listPosts.length ? (
                  <div className="flex flex-col">
                    {listPosts.map((blog, i) => (
                      <AnimationWrapper key={blog.blog_id} transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.05 }}>
                        <BlogPostCard variant="row" content={blog} author={blog.author.personal_info} />
                      </AnimationWrapper>
                    ))}
                  </div>
                ) : featured ? null : (
                  <div className="py-10 text-center">
                    <p className="font-display text-2xl font-semibold">
                      {pageState === "following" ? "Nothing here yet" : "No stories published yet"}
                    </p>
                    {pageState === "following" && (
                      <p className="mt-2 text-xl text-muted-foreground">Follow writers from their profile or a story page, and their new posts will show up here.</p>
                    )}
                  </div>
                )}
                <LoadMoreDataBtn state={blogs} fetchDataFun={fetchMore} />
              </>

              <div className="pt-2">{sidebar}</div>
            </InPageNavigation>
          </div>

          <aside className="w-[320px] flex-none max-lg:hidden">
            <div className="sticky top-[96px]">{sidebar}</div>
          </aside>
        </div>
      </div>
    </AnimationWrapper>
  );
};

export default HomePage;
