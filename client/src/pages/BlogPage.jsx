import { createContext, useContext, useEffect } from "react";
import {Link, useParams} from "react-router-dom";
import axios from "axios";
import { useState } from "react";
import AnimationWrapper from "../common/PageAnimation";
import Loader from '../components/loader.component';
import {getDay} from '../common/date'
import BlogInteraction from "../components/BlogInteraction";
import BlogPostCard from "../components/BlogPostComponent";
import BlogContent from "../components/BlogContent";
import CommentsContainer, { fetchComments } from "../components/CommentsComponent"

export const blogStructure ={

  title: "",
  desc:"",
  content: [],
  author:{personal_info:{}},
  banner:"",
  publishedAt:""

}

export const BlogContext = createContext({})

const BlogPage = () => {

    let {blog_id} = useParams();

    const [blog,setBlog] = useState(blogStructure);
    const [similarBlogs,setSimilarBlogs] = useState(null)
    const [loading,setLoading] = useState(true)
    const [likedByUser,setLikedByUser] = useState(false)
    const [commentsWrapper,setCommentsWrapper] = useState(false)
    const [totalParentCommentsLoaded,setTotalParentCommentsLoaded] = useState(0)


    let {title,content,banner,author:{personal_info:{fullName,username:author_username,profile_img}}, publishedAt}= blog;

    const fetchBlog = () => {

      axios.post(import.meta.env.VITE_HOST + '/get-blog',{blog_id})
     
      .then(async({data:{blog}})=>{

    
        blog.comments = await fetchComments({blog_id:blog._id,setParentCommentCountFunc:setTotalParentCommentsLoaded})
       
        setBlog(blog)


        axios.post(import.meta.env.VITE_HOST + '/search-blog',{tag:blog.tags[0],limit:6,eliminate_blog:blog_id})
       
        .then(({data})=>{

          setSimilarBlogs(data.blogs)

        })

        setLoading(false)

      }).catch(err=>{

        console.log(err);

        setLoading(false)

      })

    }


    useEffect(()=>{

      resetStates()

      fetchBlog()
    
    },[blog_id])


    const resetStates=()=>{

      setBlog(blogStructure)
      setSimilarBlogs(null)
      setLoading(true)
      setLikedByUser(false)
      setCommentsWrapper(false)
      setTotalParentCommentsLoaded(0)
    }

    // ~225 words per minute across text blocks.
    const readMinutes = (() => {
      const blocks = content?.[0]?.blocks || [];
      const text = blocks.map(b => [b.data?.text, ...(b.data?.items || []).map(it => (typeof it === "string" ? it : it?.content))].join(" ")).join(" ");
      const words = text.replace(/<[^>]+>/g, " ").split(/s+/).filter(Boolean).length;
      return Math.max(1, Math.round(words / 225));
    })();

    if (!loading && !blog?.content?.[0]) {
      return (
        <div className="container-page flex min-h-[60vh] flex-col items-center justify-center text-center">
          <h1 className="font-display text-4xl font-bold">Post not found</h1>
          <p className="mt-3 text-xl text-muted-foreground">It may have been removed, or the link is incorrect.</p>
          <Link to="/" className="btn-dark mt-8">Back to home</Link>
        </div>
      );
    }

    return (
      <AnimationWrapper>

        {loading ? <Loader/> :

          <BlogContext.Provider value={{blog,setBlog,likedByUser,setLikedByUser,commentsWrapper,setCommentsWrapper,totalParentCommentsLoaded,setTotalParentCommentsLoaded}}>

          <CommentsContainer/>

          <article className="pb-16">
            <header className="container-page max-w-[760px] pt-10 md:pt-14">
              {blog.tags?.[0] && (
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">{blog.tags[0]}</p>
              )}
              <h1 className="mt-3 font-display text-[2.4rem] font-bold leading-[1.1] tracking-tight text-black md:text-[3.2rem]">{title}</h1>
              {blog.desc && <p className="mt-4 font-gelasio text-2xl leading-9 text-black/65">{blog.desc}</p>}

              <div className="mt-8 flex items-center gap-4">
                <Link to={`/user/${author_username}`} className="flex-none">
                  <img src={profile_img} alt="" className="!h-12 !w-12 rounded-full" />
                </Link>
                <div className="min-w-0">
                  <Link to={`/user/${author_username}`} className="block truncate text-xl font-semibold capitalize text-black hover:text-primary">{fullName}</Link>
                  <p className="text-base text-muted-foreground">
                    {getDay(publishedAt)} · {readMinutes} min read · {blog.activity?.total_reads || 0} reads
                  </p>
                </div>
              </div>
            </header>

            <div className="container-page mt-10 max-w-[1000px]">
              <img src={banner} alt="" className="!h-auto aspect-video rounded-2xl" />
            </div>

            <div className="container-page mt-8 max-w-[760px]">
              <BlogInteraction/>
              <div className="prose-blog mt-6">
                {content[0].blocks.map((block, i) => <BlogContent key={i} block={block} />)}
              </div>
              <div className="mt-12">
                <BlogInteraction/>
              </div>
            </div>
          </article>

          {similarBlogs != null && similarBlogs.length ? (
            <div className="border-t border-border bg-secondary/40 py-14">
              <div className="container-page">
                <h2 className="font-display text-3xl font-bold">More like this</h2>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {similarBlogs.slice(0, 3).map((b, i) => (
                    <AnimationWrapper key={b.blog_id} transition={{ duration: 0.6, delay: i * 0.08 }}>
                      <BlogPostCard variant="card" content={b} author={b.author.personal_info} />
                    </AnimationWrapper>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

        </BlogContext.Provider>

        }

      </AnimationWrapper>
    )
}

export default BlogPage;
