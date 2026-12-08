import { useEffect, useRef } from "react";
import { useState } from "react"


export let activeTabLineRef;
export let activeTabRef;

// defaultHidden tabs are only shown below the "hideFrom" breakpoint (their
// content is shown elsewhere on wider screens, e.g. a sidebar).
const InPageNavigation = ({ routes, defaultHidden=[], defaultActiveIndex = 0, hideFrom = "md", barClassName = "", children}) => {

    const [inPageNavIndex ,setinPageNavIndex] = useState(defaultActiveIndex);
    
    activeTabLineRef = useRef()
     activeTabRef = useRef();

     let [isResizeEventAdded,setIsResizeEventAdded] = useState(false)

     let [width,setWidth] = useState(window.innerWidth)

    const changePageState=(btn,i)=>{

            let {offsetWidth,offsetLeft} = btn;

            activeTabLineRef.current.style.width = offsetWidth + "px";
            activeTabLineRef.current.style.left = offsetLeft + "px";

            setinPageNavIndex(i)

    }

    useEffect(()=>{

      if(width > (hideFrom === "lg" ? 1023 : 766) && inPageNavIndex != defaultActiveIndex){

        changePageState(activeTabRef.current,defaultActiveIndex)
      }


      if(!isResizeEventAdded){

        window.addEventListener('resize',()=>{
          if(!isResizeEventAdded){
            setIsResizeEventAdded(true)
          }

          setWidth(window.innerWidth)

        })
      }

    },[width])

  return (
    <>
      <div className={"relative mb-6 border-b border-border flex flex-nowrap overflow-x-auto " + barClassName}>
        {routes.map((route, i) => {
          return (
            <button ref={i == defaultActiveIndex ? activeTabRef : null } key={i} className={"p-4 px-5 capitalize font-medium " 
            + (inPageNavIndex == i ? "text-black" : 
            "text-dark-grey ") + (defaultHidden.includes(route) ? (hideFrom === "lg" ? " lg:hidden " : " md:hidden ") : " " )} onClick={(e)=>{changePageState(e.target,i)}}>
                {route}
            </button>
          )
        })}
        <hr ref={activeTabLineRef} className="absolute bottom-0 h-0.5 border-0 bg-primary duration-300"/>

      </div>

      {Array.isArray(children) ? children[inPageNavIndex] : children}
    </>
  );
};

export default InPageNavigation;
