import { Link, useNavigate } from "react-router-dom";
import { useContext } from "react";
import { UserContext } from "../App";
import { removeFromSession } from "../common/Session";
import Icon from "./Icon";
import { Bookmark } from "lucide-react";
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "./ui/dropdown-menu";

const UserNavigationPanel = () => {
  const { userAuth: { username }, setUserAuth } = useContext(UserContext);

  let navigate = useNavigate();

  const signOutUser = () => {
    removeFromSession("user");
    setUserAuth({ access_token: null });
    navigate("/signin");
  };

  return (
    <DropdownMenuContent>
      <DropdownMenuItem asChild className="md:hidden">
        <Link to="/editor">
          <Icon name="fi-rr-file-edit" />
          Write
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem asChild>
        <Link to={`/user/${username}`}>
          <Icon name="fi-rr-user" />
          Profile
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem asChild>
        <Link to="/reading-list">
          <Bookmark className="h-4 w-4" />
          Reading list
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem asChild>
        <Link to="/dashboard/blogs">
          <Icon name="fi-rr-dashboard" />
          Dashboard
        </Link>
      </DropdownMenuItem>

      <DropdownMenuItem asChild>
        <Link to="/settings/edit-profile">
          <Icon name="fi-rr-settings" />
          Settings
        </Link>
      </DropdownMenuItem>

      <DropdownMenuSeparator />

      <DropdownMenuItem onClick={signOutUser} className="flex-col items-start gap-0">
        <h1 className="font-semibold text-black">Sign Out</h1>
        <p className="text-muted-foreground text-sm">@{username}</p>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
};

export default UserNavigationPanel;
