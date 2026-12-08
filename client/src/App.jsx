import { Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import UserAuthForm from "./pages/UserAuthForm";
import { createContext, lazy, Suspense, useEffect, useState } from "react";
import { lookInSession } from "./common/Session";
import HomePage from "./pages/HomePage";
import SearchPage from "./pages/SearchPage";
import PageNotFound from "./pages/PageNotFound";
import ProfilePage from "./pages/ProfilePage";
import BlogPage from "./pages/BlogPage";
import SideNav from "./components/SideNav";
import Loader from "./components/loader.component";
import { Toaster } from "react-hot-toast";

// Writer-only pages load on demand, so readers don't download the editor.
const EditorPage = lazy(() => import("./pages/EditorPage"));
const ChangePassword = lazy(() => import("./pages/ChangePassword"));
const EditProfilePage = lazy(() => import("./pages/EditProfilePage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const ManageBlogs = lazy(() => import("./components/ManageBlogs"));
const ReadingListPage = lazy(() => import("./pages/ReadingListPage"));

export const UserContext = createContext({});

const App = () => {

  const [userAuth, setUserAuth] = useState({});

  useEffect(() => {
    
    let userSession = lookInSession("user");

    userSession ? setUserAuth(JSON.parse(userSession)) : setUserAuth({ access_token: null });

  }, []);

  return (

    <UserContext.Provider value={{ userAuth, setUserAuth }}>
      {/* One toaster for the whole app, styled by the theme. */}
      <Toaster
        position="bottom-center"
        toastOptions={{ style: { background: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))", border: "1px solid hsl(var(--border))", fontSize: "15px" } }}
      />
      <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/editor/:blog_id" element={<EditorPage />} />
        <Route path="/" element={<NavBar />}>
          <Route index element={<HomePage />} />
          <Route path="dashboard" element={<SideNav />}>
            <Route path="blogs" element={<ManageBlogs />} />
            <Route path="notifications" element={<NotificationsPage />} />
          </Route>
          <Route path="/settings" element={<SideNav />}>
            <Route path="edit-profile" element={<EditProfilePage />} />
            <Route path="change-password" element={<ChangePassword />} />
          </Route>
          <Route path="signin" element={<UserAuthForm type="sign-in" />} />
          <Route path="signup" element={<UserAuthForm type="sign-up" />} />
          <Route path="search/:query" element={<SearchPage />} />
          <Route path="user/:id" element={<ProfilePage />} />
          <Route path="blog/:blog_id" element={<BlogPage />} />
          <Route path="reading-list" element={<ReadingListPage />} />
          <Route path="*" element={<PageNotFound />} />
        </Route>
      </Routes>
      </Suspense>
    </UserContext.Provider>

  );
};

export default App;
