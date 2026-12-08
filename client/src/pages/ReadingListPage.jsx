import axios from "axios";
import { useContext, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Bookmark } from "lucide-react";
import { UserContext } from "../App";
import AnimationWrapper from "../common/PageAnimation";
import { filterPaginationData } from "../common/FilterPaginationData";
import Loader from "../components/loader.component";
import BlogPostCard from "../components/BlogPostComponent";
import LoadMoreDataBtn from "../components/LoadMoreDataBtn";
import { useDocumentTitle } from "../common/theme";

// Stories the signed-in reader saved with the bookmark button, newest first.
const ReadingListPage = () => {
  const { userAuth: { access_token } } = useContext(UserContext);
  const [blogs, setBlogs] = useState(null);

  useDocumentTitle("Reading list");

  const fetchSaved = ({ page = 1 }) => {
    axios.post(import.meta.env.VITE_HOST + "/bookmarked-blogs", { page }, {
      headers: { 'Authorization': `Bearer ${access_token}` }
    })
      .then(async ({ data }) => {
        let formattedData = await filterPaginationData({
          state: blogs,
          data: data.blogs,
          page,
          countRoute: "/bookmarked-blogs-count",
          user: access_token
        });
        setBlogs(formattedData);
      }).catch(err => console.log(err));
  };

  useEffect(() => {
    if (access_token) fetchSaved({ page: 1 });
  }, [access_token]);

  // Session is still loading (undefined) vs. signed out (null).
  if (access_token === null) return <Navigate to="/signin" />;

  return (
    <AnimationWrapper>
      <div className="container-page max-w-[820px] py-12 md:py-16">
        <div className="border-b border-black pb-4">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Your library</p>
          <h1 className="mt-2 font-display text-5xl font-semibold tracking-tight">Reading list</h1>
          {blogs?.totalDocs ? (
            <p className="mt-2 text-xl text-muted-foreground">{blogs.totalDocs} saved {blogs.totalDocs === 1 ? "story" : "stories"}</p>
          ) : null}
        </div>

        {blogs == null ? (
          <Loader />
        ) : blogs.results.length ? (
          <div className="mt-4">
            {blogs.results.map((blog, i) => (
              <AnimationWrapper key={blog.blog_id} transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.05 }}>
                <BlogPostCard variant="row" content={blog} author={blog.author.personal_info} />
              </AnimationWrapper>
            ))}
            <LoadMoreDataBtn state={blogs} fetchDataFun={fetchSaved} />
          </div>
        ) : (
          <div className="flex flex-col items-center py-20 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
              <Bookmark className="h-6 w-6 text-muted-foreground" />
            </span>
            <p className="mt-5 font-display text-3xl font-semibold">Nothing saved yet</p>
            <p className="mt-2 max-w-md text-xl text-muted-foreground">Tap the bookmark icon on any story to keep it here for later.</p>
            <Link to="/" className="btn-dark mt-8">Browse stories</Link>
          </div>
        )}
      </div>
    </AnimationWrapper>
  );
};

export default ReadingListPage;
