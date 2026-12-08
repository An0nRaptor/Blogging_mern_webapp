import { Link } from "react-router-dom";
import { getFullDay } from "../common/date";
import Icon from "./Icon";

const AboutUser = ({className,bio,social_links,joinedAt}) => {
  return (
    <div className={"mt-4 " + (className || "")}>
        <p className="font-gelasio text-xl leading-8 text-black/80">{bio.length ? bio : 'No bio yet.'}</p>
        <div className="flex gap-x-5 gap-y-2 flex-wrap my-6 items-center text-dark-grey">
        {
            Object.keys(social_links).map((key)=>{

                let link = social_links[key]

                 return link ? <Link to={link} key={key} target="_blank" rel="noopener noreferrer" aria-label={key} title={key}>
                 <Icon name={(key != 'website' ? "fi-brands-" + key : "fi-rr-globe")} className="text-2xl hover:text-black" />
                 
                 </Link> : " "
            })
        }
        </div>
        <p className="text-base text-dark-grey">Joined {getFullDay(joinedAt)}</p>
    </div>
  )
}

export default AboutUser;