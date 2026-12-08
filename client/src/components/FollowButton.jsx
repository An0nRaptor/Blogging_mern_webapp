import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-hot-toast";
import { UserContext } from "../App";
import { Button } from "./ui/button";

// Follow / Following toggle for a writer. Hidden on your own profile.
// onChange receives the writer's new follower count.
const FollowButton = ({ username, onChange, size = "sm", className = "" }) => {
  const { userAuth: { access_token, username: me } } = useContext(UserContext);
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!access_token || !username || username === me) return;
    axios.post(import.meta.env.VITE_HOST + "/follow-status", { username }, {
      headers: { 'Authorization': `Bearer ${access_token}` }
    }).then(({ data }) => setFollowing(data.following))
      .catch(err => console.log(err));
  }, [access_token, username]);

  if (!username || username === me) return null;

  const toggle = () => {
    if (!access_token) {
      toast.error("Sign in to follow writers");
      return navigate("/signin");
    }
    setBusy(true);
    setFollowing(f => !f);
    axios.post(import.meta.env.VITE_HOST + "/follow-user", { username }, {
      headers: { 'Authorization': `Bearer ${access_token}` }
    }).then(({ data }) => {
      setFollowing(data.following);
      onChange?.(data.total_followers);
    }).catch(err => {
      setFollowing(f => !f);
      toast.error(err.response?.data?.error || "Couldn't update. Please try again.");
    }).finally(() => setBusy(false));
  };

  return (
    <Button
      variant={following ? "outline" : "dark"}
      size={size}
      onClick={toggle}
      disabled={busy}
      aria-pressed={following}
      className={"min-w-[96px] " + className}>
      {following ? "Following" : "Follow"}
    </Button>
  );
};

export default FollowButton;
