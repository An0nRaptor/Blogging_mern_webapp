import axios from "axios";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Loader from "../components/loader.component";
import AnimationWrapper from "../common/PageAnimation";
import { useContext } from "react";
import { UserContext } from "../App";
import AboutUser from "../components/AboutComponent";
import { filterPaginationData } from "../common/FilterPaginationData";
import InPageNavigation from "../components/InPageNavigation";
import BlogPostCard from "../components/BlogPostComponent";
import NoDataMessage from "../components/NoDataComponent";
import LoadMoreDataBtn from "../components/LoadMoreDataBtn";
import PageNotFound from "./PageNotFound";
import { Avatar, AvatarImage, AvatarFallback } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import FollowButton from "../components/FollowButton";
import { useDocumentTitle, titleCase } from "../common/theme";

export const profileDataStructure = {

  personal_info: {
    fullName: "",
    username: "",
    profile_img: "",
    bio: "",
  },

  account_info: {
    total_posts: 0,
    total_reads: 0,
  },

  social_links: {},

  joinedAt: "",
};

const ProfilePage = () => {

  let { id: profileId } = useParams();
  let [ profile, setProfile ] = useState(profileDataStructure);
  let [loading, setLoading] = useState(true);
  let [blogs,setBlogs] = useState(null)
  let [profileLoaded,setProfileLoaded] = useState(""); 


  let {personal_info: { fullName, username: profile_username, profile_img, bio },
      account_info: { total_posts, total_reads, total_followers },
      social_links,joinedAt} = profile;


  let {userAuth:{username}} = useContext(UserContext)

  useDocumentTitle(titleCase(fullName));

  const fetchUserProfile = () => {
    
    axios.post(import.meta.env.VITE_HOST + "/get-profile", { username: profileId })

      .then(({ data: user }) => {
        
        if(user !== null){

          setProfile(user);
        }
        setProfileLoaded(profileId);
        getBlogs({user_id:user._id})
        setLoading(false)

      }).catch((err) => {

        setLoading(false)
        // return res.status(500).json({ error: err.message });
      });
  };


  const getBlogs=({page = 1, user_id})=>{

      user_id = user_id == undefined ? blogs.user_id : user_id;

      axios.post(import.meta.env.VITE_HOST + "/search-blog", {

        author: user_id,
        page

      }).then((async({data})=>{

        let formattedData = await filterPaginationData({

          state:blogs,
          data:data.blogs,
          page,
          countRoute:'/search-blogs-count',
          data_to_send:{author:user_id}

        })

        formattedData.user_id = user_id

        setBlogs(formattedData)


      }))


  }

  useEffect(() => {
    
    if(profileId !== profileLoaded){

      setBlogs(null)
      
    }

    if(blogs == null){

      resetState();
      fetchUserProfile();
    }

  }, [profileId,blogs]);


    const resetState=()=>{

      setProfile(profileDataStructure);
      setLoading(true);
      setProfileLoaded("")

    }

  return (
    <>
        <AnimationWrapper>
          {loading ? <Loader/> :  
          profile_username.length ? 
            <div className="container-page max-w-[1000px] py-12 md:py-16">
              <div className="flex flex-col gap-6 border-b border-black pb-8 sm:flex-row sm:items-center">
                <Avatar className="h-28 w-28 flex-none sm:h-32 sm:w-32">
                  <AvatarImage src={profile_img} />
                  <AvatarFallback className="text-4xl">{fullName?.[0]}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-5xl font-semibold capitalize tracking-tight">{fullName}</h1>
                  <p className="mt-1 text-xl text-muted-foreground">@{profile_username}</p>
                  <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-base text-muted-foreground">
                    <span><strong className="font-semibold text-black">{(total_followers || 0).toLocaleString()}</strong> {total_followers === 1 ? "follower" : "followers"}</span>
                    <span><strong className="font-semibold text-black">{total_posts.toLocaleString()}</strong> {total_posts === 1 ? "story" : "stories"}</span>
                    <span><strong className="font-semibold text-black">{total_reads.toLocaleString()}</strong> {total_reads === 1 ? "read" : "reads"}</span>
                  </p>
                </div>
                <div className="flex gap-3">
                  {profileId == username ? (
                    <Button asChild variant="light" size="sm">
                      <Link to="/settings/edit-profile">Edit profile</Link>
                    </Button>
                  ) : (
                    <FollowButton
                      username={profile_username}
                      size="default"
                      onChange={n => setProfile(p => ({ ...p, account_info: { ...p.account_info, total_followers: n } }))}
                    />
                  )}
                </div>
              </div>

              <div className="mt-8 md:flex md:gap-14">
                <div className="min-w-0 flex-1">
                  <InPageNavigation
                    routes={["Stories", "About"]}
                    defaultHidden={["About"]}>

                    <>
                      {blogs == null ? (
                        <Loader />
                      ) : (
                        blogs.results.length ? blogs.results.map((blog, i) => {
                          return (
                            <AnimationWrapper
                              transition={{ duration: 0.5, delay: Math.min(i, 6) * 0.05 }}
                              key={i}>
                              <BlogPostCard
                                content={blog}
                                author={blog.author.personal_info}
                              />
                            </AnimationWrapper>
                          );
                        }) : <NoDataMessage message="No stories published yet" />
                      )}

                      <LoadMoreDataBtn state={blogs} fetchDataFun={getBlogs} />
                    </>

                    <AboutUser bio={bio} social_links={social_links} joinedAt={joinedAt} />

                  </InPageNavigation>
                </div>
                <aside className="w-[280px] flex-none max-md:hidden">
                  <h2 className="border-b border-border pb-3 text-sm font-semibold uppercase tracking-[0.16em] text-black">About</h2>
                  <AboutUser bio={bio} social_links={social_links} joinedAt={joinedAt} />
                </aside>
              </div>
            </div>
              : <PageNotFound/> 
          }
        </AnimationWrapper>

      
    </>
  );
};

export default ProfilePage;
