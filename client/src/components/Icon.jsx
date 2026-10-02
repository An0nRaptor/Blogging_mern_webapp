import {
    User, FilePenLine, X, MessageCircleMore, Bell, Trash2, Settings, Search, Lock, LockOpen,
    Feather, Mail, FileText, LayoutDashboard, AlignLeft, Heart, Globe, AtSign, KeyRound
} from "lucide-react";

// Replaces the Flaticon icon font (three ~600 KB font files) with tree-shaken
// SVGs. Accepts the old class names ("fi-rr-user", "fi fi-brands-github") so
// call sites stay readable. Icons size with the font (1em), like the font did.

const brand = path => function BrandIcon(props) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
            <path d={path} />
        </svg>
    );
};

const BRANDS = {
    github: brand("M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"),
    twitter: brand("M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"),
    youtube: brand("M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z"),
    facebook: brand("M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07Z"),
    instagram: brand("M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92-.06-1.27-.07-1.64-.07-4.85s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z")
};

const ICONS = {
    user: User,
    "file-edit": FilePenLine,
    cross: X,
    "comment-dots": MessageCircleMore,
    bell: Bell,
    trash: Trash2,
    settings: Settings,
    search: Search,
    lock: Lock,
    unlock: LockOpen,
    feather: Feather,
    envelope: Mail,
    document: FileText,
    dashboard: LayoutDashboard,
    "bars-staggered": AlignLeft,
    heart: Heart,
    globe: Globe,
    at: AtSign,
    key: KeyRound
};

export default function Icon({ name = "", className = "", ...props }) {
    // "fi fi-rr-user" / "fi-sr-heart" / "fi-brands-github" -> style + icon name
    const token = String(name).split(/\s+/).find(t => t.startsWith("fi-")) || "";
    const match = token.match(/^fi-([a-z]+)-(.+)$/);
    if (!match) return null;
    const [, style, key] = match;

    const Brand = style === "brands" ? BRANDS[key] : null;
    const Glyph = Brand || ICONS[key];
    if (!Glyph) return null;

    const size = { width: "1em", height: "1em" };
    const cls = `inline-block shrink-0 align-[-0.125em] ${className}`.trim();
    if (Brand) return <Brand {...size} className={cls} {...props} />;
    // "sr"/"sb" were the solid styles: render filled.
    const filled = style.startsWith("s");
    return <Glyph {...size} className={cls} aria-hidden="true" strokeWidth={style.startsWith("b") ? 2.5 : 2} fill={filled ? "currentColor" : "none"} {...props} />;
}
