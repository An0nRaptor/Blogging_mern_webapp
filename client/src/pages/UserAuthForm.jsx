import AnimationWrapper from "../common/PageAnimation";
import InputBoxComponent from "../components/InputBoxComponent";
import fullLogo from "../imgs/full-logo.png";
import { Link, Navigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import axios from "axios";
import { storeInSession } from "../common/Session";
import { UserContext } from "../App";
import { useContext, useRef, useState } from "react";
import { Button } from "../components/ui/button";
import Icon from "../components/Icon";

const UserAuthForm = ({ type }) => {

  const [redirect, setRedirect] = useState(false);
  const formRef = useRef(null);

  // Access to the user context
  let {userAuth:{access_token},setUserAuth} = useContext(UserContext);

  const userAuthThroughServer = (serverRoute, formData) => {


      //We can use import whne working with vite dont forget to use prefix as VITE otherwise it wont work
      axios.post(import.meta.env.VITE_HOST + serverRoute , formData).then(({data})=>{

        storeInSession("user",JSON.stringify(data))

        // store Data in the session
        setUserAuth(data)
        // console.log(sessionStorage);
        setRedirect(false)

      }).catch(({response})=>{

        console.log("Response" + response);

        // toast.error(response.data.error)

      })

  }

  //HANDLESUBMIT
  const handleSubmit =(e)=>{

    e.preventDefault();

    let serverRoute = type == "sign-in" ? "/signin" : "/signup";

    let emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/; // regex for email
    let passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,20}$/; // regex for password


    // formdata
    let form = new FormData(formRef.current);

    let formData = {};

    for(let [key,value] of form.entries()){

      formData[key] = value;

    }

    const {fullname,email,password} = formData;

    // FormValidation
    if(fullname){

      if(fullname.length < 3){

         return toast.error("Fullname must be atleast 3 letters long.")

        }
      }

    if(!email.length){

        return toast.error("Enter Email")
    }

    if(!emailRegex.test(email)){

        return toast.error("Email is invalid")
    }

    if(type !== "sign-in" && !passwordRegex.test(password)){

        return toast.error("Password should be 6 to 20 characters long with a numeric, 1 lowercase and 1 uppercase letter")
    }

      userAuthThroughServer(serverRoute,formData);

  }

  // GoogleAuth
  const handleGoogleAuth =async(e)=>{

    e.preventDefault();

     // Firebase is only loaded when someone actually clicks "Continue with Google".
     const { authWithGoogle } = await import("../common/Firebase");
     await authWithGoogle().then((user)=>{

        console.log(user);

      let serverRoute = "/googleauth";

      let formData = {accessToken: user.accessToken }

      userAuthThroughServer(serverRoute,formData);

    }).catch((err)=>{

      toast.error('Trouble logging through google!')

      return console.log(err);

    })

  }

  return (

    redirect || access_token ? <Navigate to="/" /> : <AnimationWrapper key={type}>


      <section className="grid min-h-svh lg:grid-cols-2">

        {/* Form side */}
        <div className="flex flex-col gap-4 p-6 md:p-10">
          <div className="flex justify-center md:justify-start">
            <Link to="/" className="inline-flex">
              <img src={fullLogo} className="h-7 dark:invert" alt="Blogspace" />
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center">
            <form ref={formRef} id="formElement" name="form" className="w-full max-w-sm">
              <div className="mb-8 text-center md:text-left">
                <h1 className="text-3xl font-gelasio capitalize mb-2">
                  {type === "sign-in" ? "Welcome back" : "Join us today"}
                </h1>
                <p className="text-muted-foreground">
                  {type === "sign-in"
                    ? "Sign in to continue reading and writing."
                    : "Create an account to start writing."}
                </p>
              </div>

              {type != "sign-in" ? (
                <>
                <InputBoxComponent
                  type="text"
                  name="fullName"
                  placeholder="Full Name"
                  icon="fi-rr-user"/>
                {/* Spam trap: hidden from people, so only bots fill it in. */}
                <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label>
                </div>
                </>
              ) : (" ")}

              <InputBoxComponent
                type="email"
                name="email"
                placeholder="Email"
                icon="fi-rr-envelope"/>

              <InputBoxComponent
                type="password"
                name="password"
                placeholder="Password"
                icon="fi-rr-key"/>

              <Button className="w-full mt-2" size="lg" type="submit" onClick={handleSubmit}>
                {type === "sign-in" ? "Sign in" : "Create account"}
              </Button>

              <div className="relative w-full flex items-center gap-3 my-7 uppercase text-xs text-muted-foreground font-semibold tracking-wide">
                <hr className="w-1/2 border-border" />
                <p>or</p>
                <hr className="w-1/2 border-border" />
              </div>

              <Button variant="outline" className="w-full" size="lg" onClick={handleGoogleAuth}>
                <svg viewBox="0 0 48 48" className="w-5" aria-hidden="true">
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
                  <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2A11.9 11.9 0 0 1 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3a12 12 0 0 1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
                </svg>
                Continue with Google
              </Button>

              {type == "sign-in" && (
                <Button
                  variant="ghost"
                  className="mt-3 w-full"
                  size="lg"
                  type="button"
                  onClick={() => userAuthThroughServer("/signin", { email: "demo@blogspace.dev", password: "Demo1234" })}
                >
                  Try the demo account
                </Button>
              )}

              {type == "sign-in" ? (
                <p className="mt-8 text-muted-foreground text-sm text-center">
                  Don't have an account?{" "}
                  <Link to="/signup" className="text-primary font-medium hover:underline">
                    Join us today.
                  </Link>
                </p>

                ) : (

                <p className="mt-8 text-muted-foreground text-sm text-center">
                  Already have an account?{" "}
                  <Link to="/signin" className="text-primary font-medium hover:underline">
                    Sign in here.
                  </Link>
                </p>
              )}
            </form>
          </div>
        </div>

        {/* Brand side, hidden on small screens */}
        <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1b3354] via-[#24497e] to-[#5b84bd] p-10 text-[#ffffff]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "radial-gradient(circle, currentColor 1px, transparent 1px)",
              backgroundSize: "28px 28px"
            }}
          />

          <div className="relative flex items-center gap-2 text-lg font-semibold">
            <Icon name="fi-rr-feather" className="text-xl" />
            Blogspace
          </div>

          <div className="relative max-w-md">
            <p className="text-3xl font-gelasio leading-snug mb-4">
              "A place to read, write, and share ideas that matter."
            </p>
            <p className="text-[#ffffffb3]">
              Join a community of writers and readers publishing every day.
            </p>
          </div>

          <div className="relative text-sm text-[#ffffff99]">
            &copy; {new Date().getFullYear()} Blogspace. All rights reserved.
          </div>
        </div>

      </section>
    </AnimationWrapper>

  );
};

export default UserAuthForm;
