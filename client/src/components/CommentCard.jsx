import { useContext } from "react";
import { UserContext } from "../App";
import { getDay } from "../common/date";
import { Toaster,toast } from "react-hot-toast";
import CommentField from "./CommentField";
import { useState } from "react";
import { BlogContext } from "../pages/BlogPage";
import axios from "axios";
import Icon from "./Icon";

const CommentCard = ({ leftVal, index, commentData }) => {
  
  let {commented_by: {personal_info: { profile_img, fullName, username:commented_by_username }},commentedAt,comment,_id,children} = commentData;

  const {blog,blog:{comments,activity,activity:{total_parent_comments},comments:{results:commentsArr},author:{personal_info:{username:blog_author}}},setBlog,setTotalParentCommentsLoaded} = useContext(BlogContext)

  const {userAuth:{access_token,username}} = useContext(UserContext)

  const [isReplying,setIsReplying] = useState(false)



  function getParentIndex(){

    let startingPoint = index - 1;

    try{

      while(commentsArr[startingPoint].childrenLevel >= commentData.childrenLevel){

        startingPoint --;

      }

    }catch{

      startingPoint = undefined;
    }

    return startingPoint;

  }


  function removeCommentsCards(startingPoint, isDelete = false){

    if(commentsArr[startingPoint]){

      while(commentsArr[startingPoint].childrenLevel > commentData.childrenLevel){

          commentsArr.splice(startingPoint,1)

          if(!commentsArr[startingPoint]){

            break;

          }
      }

    }

    if(isDelete){

      let parentIndex = getParentIndex()

      if(parentIndex != undefined){

        commentsArr[parentIndex].children = commentsArr[parentIndex].children.filter(child=> child != _id)
       

      if(!commentsArr[parentIndex].children.length){

        commentsArr[parentIndex].isReplyLoaded = false;

      }

    }

       commentsArr.splice(index,1)

    }

    if(commentData.childrenLevel == 0 && isDelete){

      setTotalParentCommentsLoaded(preVal => preVal - 1 )

    }

    setBlog({...blog,comments:{results:commentsArr},activity:{...activity,total_parent_comments:total_parent_comments - (commentData.childrenLevel == 0 && isDelete ? 1 : 0 )}})


  }

  const loadReplies=({skip=0, currentIndex = index})=>{

    if(commentsArr[currentIndex].children.length){

      handleHideComment();

      axios.post(import.meta.env.VITE_HOST + "/get-replies",{_id:commentsArr[currentIndex]._id,skip})
       
      .then(({data:{replies}})=>{

        commentsArr[currentIndex].isReplyLoaded = true;

          for(let i = 0 ;i<replies.length; i++){

          replies[i].childrenLevel = commentsArr[currentIndex].childrenLevel + 1;

          commentsArr.splice(currentIndex + 1 + i + skip,0,replies[i])

        }

        setBlog({...blog,comments:{...comments,results:commentsArr}})
        
      }).catch(err=>{

        console.log(err);

      })

    }

  }

  const handleHideComment=()=>{

    commentData.isReplyLoaded = false;

    removeCommentsCards(index+1);

  }


  const handleClickReply=()=>{

    if(!access_token){

      return toast.error("login first to leave a reply")

    }

    setIsReplying(preVal => !preVal)

  }


  const LoadMoreRepliesButton=()=>{

    let parentIndex = getParentIndex();

    let button = <button onClick={()=>loadReplies({skip:index-parentIndex, currentIndex:parentIndex})} 

    className="text-dark-grey p-2 px-3 hover:bg-grey/30 rounded-md flex items-center gap-2">Load More</button>

      if(commentsArr[index + 1]){
    
             if(commentsArr[index + 1].childrenLevel < commentsArr[index].childrenLevel){

              if((index - parentIndex) < commentsArr[parentIndex].children.length){

                return button;
              
              } 
            }

      }else{

        if(parentIndex){

             if((index - parentIndex) < commentsArr[parentIndex].children.length){

                return button;

             }
        }

      }
    }



  const handleDeleteComment =(e)=>{

      e.target.setAttribute("disabled",true);

      axios.post(import.meta.env.VITE_HOST + '/delete-comment',{_id},{

      headers:{'Authorization': `Bearer ${access_token}` }
    
     }).then(()=>{

      e.target.removeAttribute("disabled");

      removeCommentsCards(index + 1 , true)

     }).catch(err=>{

      console.log(err);

    })}

 
  return (
    <>
    <Toaster/>
    <div className="w-full" style={{ paddingLeft: `${leftVal * 10}px` }}>
      <div className="my-5 p-6 rounded-md border border-grey">
        <div className="flex gap-3 items-center mb-8">
          <img src={profile_img} className="w-6 h-6 rounded-full" />
          <p className="line-clamp-1">
            {fullName} @{commented_by_username}
          </p>
          <p className="min-w-fit">{getDay(commentedAt)}</p>
        </div>
        <p className="font-gelasio text-xl ml-3">{comment}</p>

        <div className="flex gap-5 items-center mt-5">
        {
          commentData.isReplyLoaded ? <button className="text-dark p-2 px-3 hover:bg-grey/30 rounded-md flex items-center gap-2" onClick={handleHideComment}>
          <Icon name="fi-rs-comment-dots" />Hide Reply
          </button> : <button onClick={loadReplies} className="text-dark p-2 px-3 hover:bg-grey/30 rounded-md flex items-center gap-2">
          <Icon name="fi-rs-comment-dots" />{children.length} Reply 
          </button> 
        }
          <button onClick={handleClickReply} className="underline">Reply</button>
            
            {
              username == commented_by_username || username == blog_author ? <button className="p-2 px-3 rounded-md border border-grey ml-auto hover:bg-red/30 hover:text-red flex items-center" onClick={handleDeleteComment}>
              <Icon name="fi-rr-trash" className="pointer-events-none" />
              </button> : ''
            }
        </div>
        
          {
            isReplying ? <div className="mt-8">

              <CommentField action="reply" index={index} replyingTo={_id} setIsReplying={setIsReplying}/>

            </div> : ""
          }
       
      </div>

         <LoadMoreRepliesButton/>

    </div>
    </>
    );
  }

export default CommentCard;
