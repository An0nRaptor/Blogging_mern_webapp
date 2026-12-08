import { useParams } from "react-router-dom"
import InPageNavigation from "../components/InPageNavigation";
import Loader from "../components/loader.component";
import AnimationWrapper from "../common/PageAnimation";
import BlogPostCard from "../components/BlogPostComponent";
import { useEffect, useState } from "react";
import axios from "axios";
import {filterPaginationData} from "../common/FilterPaginationData";
import NoDataMessage from "../components/NoDataComponent";
import LoadMoreDataBtn from "../components/LoadMoreDataBtn";
import UserCardComponent from "../components/UserCardComponent";
import { useDocumentTitle } from "../common/theme";

const SearchPage = () => {

    let { query} = useParams();
    let [blogs,setBlogs] = useState(null);
    let [users,setUsers] = useState(null);

    useDocumentTitle(`Search: ${query}`);

    const searchBlogs = ({page = 1, create_new_arr = false})=>{

        axios.post(import.meta.env.VITE_HOST + "/search-blog",{query,page,limit:5})
        
        .then(async({ data }) => {
          
          let formattedData = await filterPaginationData({
  
              state:blogs,
              data:data.blogs,
              page,
              countRoute:"/search-blogs-count",
              data_to_send:{query},
              create_new_arr
  
          })
          
          setBlogs(formattedData);
       
        }).catch((err) => console.log(err))}


        
        const fetchUsers = ()=>{

            axios.post(import.meta.env.VITE_HOST + "/search-users",{query})
            .then(({data:{users}})=>{

                setUsers(users)
            })

        }

            useEffect(()=>{
                
                resetState()
            
                searchBlogs({page:1,create_new_arr:true})

                fetchUsers()
    
        },[query])


        const resetState=()=>{

            setBlogs(null)
            setUsers(null)

        }
    
        const UserCardWrapper=()=>{

            return (
                <>
                    {
                        users == null ? <Loader/> : users.length ? 
                        users.map((user,i)=>{
                            return <AnimationWrapper key={i} transition={{duration:1, delay:i * 0.08}}>
                            <UserCardComponent user={user}/>
                            </AnimationWrapper>
                        })
                        : <NoDataMessage message="No writers found"/>
                    }
                </>
            )
        }

  
  return (

    <div className="container-page py-10 md:py-14">
        <div className="border-b border-black pb-4">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">Search results</p>
            <h1 className="mt-2 font-display text-5xl font-semibold tracking-tight">“{query}”</h1>
        </div>

        <div className="mt-8 flex gap-14">
            <div className="min-w-0 flex-1">
                <InPageNavigation routes={["Stories", "Writers"]} defaultHidden={["Writers"]}>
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
                                        author={blog.author.personal_info}/>
                                </AnimationWrapper>
                            );
                        }) : <NoDataMessage message="No stories match your search"/>
                    )}
                    <LoadMoreDataBtn state={blogs} fetchDataFun={searchBlogs}/>
                    </>
                    <UserCardWrapper/>
                </InPageNavigation>
            </div>
            <aside className="w-[320px] flex-none max-md:hidden">
                <h2 className="border-b border-black pb-3 text-sm font-semibold uppercase tracking-[0.16em] text-black">Writers</h2>
                <div className="mt-2"><UserCardWrapper/></div>
            </aside>
        </div>
    </div>


  )
            }

export default SearchPage