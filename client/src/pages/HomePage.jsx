import axios from "axios";
import { Link } from "react-router-dom";
import AnimationWrapper from "../common/PageAnimation";
import InPageNavigation from "../components/InPageNavigation";
import { useEffect, useState } from "react";
import Loader from "../components/loader.component";
import BlogPostCard from "../components/BlogPostComponent";
import MinimalBlogPost from "../components/NoBannerBlogPosts";
import {activeTabRef } from "../components/InPageNavigation";
import NoDataMessage from "../components/NoDataComponent";
import { filterPaginationData } from "../common/FilterPaginationData";
import LoadMoreDataBtn from "../components/LoadMoreDataBtn";
import { Badge } from "../components/ui/badge";
import { TrendingUp } from "lucide-react";

const HomePage = () => {
  let [blogs, setBlogs] = useState(null);
  let [trendingBlogs, setTrendingBlogs] = useState(null);
  let [pageState,setPageState] = useState("home")

  let categories = [
    "programming",
    "bollywood",
    "hollywood",
    "frontend",
    "tech",
    "nature",
    "travel",
  ];

  const fetchLatestBlogs = ({page=1}) => {

    axios.post(import.meta.env.VITE_HOST + "/latest-blogs",{page})
      .then(async({ data }) => {
        
        let formattedData = await filterPaginationData({

  
            state:blogs,
            data:data.blogs,
            page,
            countRoute:"/all-latest-blogs-count"

        })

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


  const fetchBlogsbyCategory=({page = 1})=>{

    axios.post(import.meta.env.VITE_HOST + "/search-blog" ,{tag:pageState,page})
    .then(async({data})=>{

      let formattedData = await filterPaginationData({

            state:blogs,
            data:data.blogs,
            page,
            countRoute:"/search-blogs-count",
            data_to_send:{tag:pageState} 

        })

        setBlogs(formattedData);
    }).catch((err)=>{
      console.log(err);
    })

  }

  const loadBlogByCategory=(e)=>{

    
    let category = e.target.innerText.toLowerCase();
    setBlogs(null);

    if(pageState == category){

      setPageState("home")
      return
    }

    setPageState(category)
  }

  useEffect(() => {

    activeTabRef.current.click();

    if(pageState == "home"){

      fetchLatestBlogs({page:1});
    }else{
      fetchBlogsbyCategory({page:1})
    }

    if(!trendingBlogs){
      fetchTrendingBlogs();

    }
  }, [pageState]);


  const isHome = pageState === "home";
  const results = blogs?.results || [];
  const featured = isHome && results.length ? results[0] : null;
  const gridPosts = featured ? results.slice(1) : results;

  const sidebar = (
    <div className="flex flex-col gap-6">
      <div className="surface p-6">
        <h2 className="font-display text-xl font-bold">Explore topics</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((category, i) => (
            <button key={i} onClick={loadBlogByCategory}>
              <Badge variant={pageState == category ? "active" : "default"} className="cursor-pointer px-3.5 py-1.5 text-base capitalize">
                {category}
              </Badge>
            </button>
          ))}
        </div>
      </div>
      <div className="surface p-6">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          Trending <TrendingUp className="h-4 w-4 text-primary" />
        </h2>
        <div className="mt-2 divide-y divide-border">
          {trendingBlogs == null ? <Loader /> : trendingBlogs.length ? trendingBlogs.map((blog, i) => (
            <MinimalBlogPost key={i} blog={blog} index={i} />
          )) : <NoDataMessage message="No trending blogs" />}
        </div>
      </div>
    </div>
  );

  return (
    <AnimationWrapper>
      {isHome && (
        <div className="relative overflow-hidden border-b border-border bg-[radial-gradient(ellipse_80%_70%_at_20%_0%,hsl(var(--accent)),transparent_70%)]">
          <div className="container-page py-14 md:py-20">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Blogspace</p>
            <h1 className="mt-4 max-w-3xl font-display text-[2.6rem] font-bold leading-[1.08] tracking-tight text-black md:text-6xl">
              Read. Write. Share ideas that matter.
            </h1>
            <p className="mt-5 max-w-2xl font-gelasio text-2xl leading-9 text-black/70">
              A home for thoughtful writing on technology, travel, film and more. Publish rich posts, save drafts and join the conversation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/editor" className="btn-dark">Start writing</Link>
              <a href="#stories" className="btn-light">Explore stories</a>
            </div>
          </div>
        </div>
      )}

      <div id="stories" className="container-page scroll-mt-24 py-10 md:py-14">
        <div className="flex gap-10">
          <div className="min-w-0 flex-1">
            {!isHome && (
              <div className="mb-6 flex items-center justify-between">
                <h1 className="font-display text-3xl font-bold capitalize">#{pageState}</h1>
                <button onClick={() => { setBlogs(null); setPageState("home"); }} className="text-base font-medium text-primary hover:underline">All stories</button>
              </div>
            )}
            <InPageNavigation routes={[isHome ? "latest stories" : pageState, "trending"]} defaultHidden={["trending"]} hideFrom="lg">
              <>
                {blogs == null ? (
                  <Loader />
                ) : results.length ? (
                  <div className="flex flex-col gap-6 pt-2">
                    {featured && (
                      <AnimationWrapper transition={{ duration: 0.6 }}>
                        <BlogPostCard variant="featured" content={featured} author={featured.author.personal_info} />
                      </AnimationWrapper>
                    )}
                    <div className="grid gap-6 sm:grid-cols-2">
                      {gridPosts.map((blog, i) => (
                        <AnimationWrapper key={blog.blog_id} transition={{ duration: 0.6, delay: i * 0.08 }}>
                          <BlogPostCard variant="card" content={blog} author={blog.author.personal_info} />
                        </AnimationWrapper>
                      ))}
                    </div>
                  </div>
                ) : (
                  <NoDataMessage message="No stories published yet" />
                )}
                <LoadMoreDataBtn state={blogs} fetchDataFun={isHome ? fetchLatestBlogs : fetchBlogsbyCategory} />
              </>

              <div className="pt-2">{sidebar}</div>
            </InPageNavigation>
          </div>

          <aside className="w-[340px] flex-none max-lg:hidden">
            <div className="sticky top-[104px]">{sidebar}</div>
          </aside>
        </div>
      </div>
    </AnimationWrapper>
  );
};

export default HomePage;
