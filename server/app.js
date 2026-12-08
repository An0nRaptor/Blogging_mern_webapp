// Blogging API. Same routes and response shapes the client already uses,
// with ownership checks, validation and consistent error handling.
// Runs locally via server.js and on Netlify as a function (netlify/functions/api.js).
import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import jwt from "jsonwebtoken";
import cors from "cors";
import admin from "firebase-admin";
import { getAuth } from "firebase-admin/auth";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import User from "./Schema/User.js";
import Blog from "./Schema/Blog.js";
import Notification from "./Schema/Notification.js";
import Comment from "./Schema/Comment.js";

const app = express();
app.disable("x-powered-by");

// Netlify calls the function as /.netlify/functions/api/<route>; the site
// rewrites /api/<route> to it. Strip either prefix so routes stay "/signin" etc.
app.use((req, _res, next) => {
    req.url = req.url.replace(/^\/\.netlify\/functions\/api/, "").replace(/^\/api(?=\/|$)/, "") || "/";
    next();
});
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// ---------- Infrastructure ----------

let connecting = null;
function connectDB() {
    if (mongoose.connection.readyState === 1) return Promise.resolve();
    if (!connecting) {
        connecting = mongoose
            .connect(process.env.DB_LOCATION, { autoIndex: true, serverSelectionTimeoutMS: 8000 })
            .catch(err => {
                connecting = null;
                throw err;
            });
    }
    return connecting;
}
app.use(async (_req, _res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        next(err);
    }
});

// Verifying Google ID tokens only needs the public project id; no private
// service-account key is required (or stored) anywhere.
if (!admin.apps.length) {
    admin.initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "reactjs-blog-project" });
}

const s3 = new S3Client({
    region: "ap-south-1",
    // AWS_* names are reserved on Netlify Functions (AWS Lambda), so production uses S3_*.
    credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY || process.env.AWS_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY
    }
});
const BUCKET = "blogging-website-project";

const JWT_SECRET = () => process.env.SECRECT_ACCESS_KEY;
const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/;
const passwordRegex = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,20}$/;
const PASSWORD_RULE = "Password should be 6 to 20 characters long with a numeric, 1 lowercase and 1 uppercase letter";

class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
// Express 4 doesn't catch async errors itself.
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// User input goes into regexes for search: escape it so it can't break or hang the server.
const safeRegex = q => new RegExp(String(q || "").slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
const str = v => (typeof v === "string" ? v : "");
const isId = id => mongoose.isValidObjectId(id);

function readUserId(req) {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) return null;
    try {
        return jwt.verify(token, JWT_SECRET()).id;
    } catch {
        return undefined;
    }
}

const verifyJWT = (req, res, next) => {
    const id = readUserId(req);
    if (id === null) return res.status(401).json({ error: "No access token" });
    if (!id) return res.status(403).json({ error: "Access token is invalid" });
    req.user = id;
    next();
};

const formatDatatoSend = user => ({
    access_token: jwt.sign({ id: user._id }, JWT_SECRET(), { expiresIn: "7d" }),
    profile_img: user.personal_info.profile_img,
    username: user.personal_info.username,
    fullname: user.personal_info.fullName
});

async function generateUsername(email) {
    let username = email.split("@")[0].replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 20) || "user";
    if (await User.exists({ "personal_info.username": username })) username += nanoid().substring(0, 5);
    return username;
}

const AUTHOR_FIELDS = "personal_info.profile_img personal_info.username personal_info.fullName -_id";

// ---------- Uploads ----------

// Signed S3 upload URL. Login required, so the bucket can't be used by strangers.
app.get("/get-upload-url", verifyJWT, route(async (_req, res) => {
    const Key = `${nanoid()}-${Date.now()}.jpeg`;
    const uploadURL = await getSignedUrl(s3, new PutObjectCommand({ Bucket: BUCKET, Key, ContentType: "image/jpeg" }), { expiresIn: 600 });
    res.status(200).json({ uploadURL });
}));

// ---------- Auth ----------

app.post("/signup", route(async (req, res) => {
    const fullName = str(req.body.fullName).trim();
    const email = str(req.body.email).trim().toLowerCase();
    const password = str(req.body.password);
    // Honeypot: a field people never see. Bots that fill every input are turned away.
    if (str(req.body.company).trim()) throw new HttpError(403, "Sign up failed. Please try again.");
    if (fullName.length < 3) throw new HttpError(403, "Fullname must be atleast 3 letters long.");
    if (!email.length) throw new HttpError(403, "Enter Email");
    if (!emailRegex.test(email)) throw new HttpError(403, "Email is invalid");
    if (!passwordRegex.test(password)) throw new HttpError(403, PASSWORD_RULE);
    if (await User.exists({ "personal_info.email": email })) throw new HttpError(409, "Email already exists!");

    const user = await User.create({
        personal_info: { fullName, email, password: await bcrypt.hash(password, 10), username: await generateUsername(email) }
    });
    res.status(200).json(formatDatatoSend(user));
}));

app.post("/signin", route(async (req, res) => {
    const email = str(req.body.email).trim().toLowerCase();
    const user = await User.findOne({ "personal_info.email": email });
    if (user?.google_auth) throw new HttpError(403, "Account was created using google. Try logging with google");
    if (!user || !(await bcrypt.compare(str(req.body.password), user.personal_info.password || ""))) {
        throw new HttpError(403, "Incorrect email or password");
    }
    res.status(200).json(formatDatatoSend(user));
}));

app.post("/googleauth", route(async (req, res) => {
    let decoded;
    try {
        decoded = await getAuth().verifyIdToken(str(req.body.accessToken));
    } catch {
        throw new HttpError(500, "Failed to authenticate you with google. Try with some other google account");
    }
    const { email, name } = decoded;
    const picture = (decoded.picture || "").replace("s96-c", "s384-c");
    let user = await User.findOne({ "personal_info.email": email }).select("personal_info.fullName personal_info.username personal_info.profile_img google_auth");
    if (user && !user.google_auth) {
        throw new HttpError(403, "This email was signed up without google. Please log in with password to access the account");
    }
    if (!user) {
        user = await User.create({
            personal_info: { fullName: name || email.split("@")[0], email, ...(picture && { profile_img: picture }), username: await generateUsername(email) },
            google_auth: true
        });
    }
    res.status(200).json(formatDatatoSend(user));
}));

app.post("/change-password", verifyJWT, route(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!passwordRegex.test(str(currentPassword)) || !passwordRegex.test(str(newPassword))) throw new HttpError(403, PASSWORD_RULE);
    const user = await User.findById(req.user);
    if (!user) throw new HttpError(404, "User not found");
    if (user.google_auth) throw new HttpError(403, "You can't change account's password because you logged in through google");
    if (!(await bcrypt.compare(currentPassword, user.personal_info.password))) throw new HttpError(403, "Incorrect current password");
    await User.updateOne({ _id: req.user }, { "personal_info.password": await bcrypt.hash(newPassword, 10) });
    res.status(200).json({ status: "password changed" });
}));

// ---------- Blogs: reading ----------

app.post("/latest-blogs", route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = 5;
    const blogs = await Blog.find({ draft: false })
        .populate("author", AUTHOR_FIELDS)
        .sort({ publishedAt: -1 })
        .select("blog_id title desc banner activity tags publishedAt -_id")
        .skip((page - 1) * maxLimit)
        .limit(maxLimit);
    res.status(200).json({ blogs });
}));

app.post("/all-latest-blogs-count", route(async (_req, res) => {
    res.status(200).json({ totalDocs: await Blog.countDocuments({ draft: false }) });
}));

app.get("/trending-blogs", route(async (_req, res) => {
    const blogs = await Blog.find({ draft: false })
        .populate("author", AUTHOR_FIELDS)
        .sort({ "activity.total_reads": -1, "activity.total_likes": -1, publishedAt: -1 })
        .select("blog_id title publishedAt -_id")
        .limit(5);
    res.status(200).json({ blogs });
}));

function searchQuery({ tag, query, author, eliminate_blog }) {
    if (tag) return { tags: str(tag).toLowerCase(), draft: false, ...(eliminate_blog && { blog_id: { $ne: str(eliminate_blog) } }) };
    if (query) {
        const q = safeRegex(query);
        return { draft: false, $or: [{ title: q }, { desc: q }, { tags: String(query).toLowerCase().trim().slice(0, 100) }] };
    }
    if (author && isId(author)) return { author, draft: false };
    return { draft: false };
}

app.post("/search-blog", route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = Math.min(20, parseInt(req.body.limit, 10) || 2);
    const blogs = await Blog.find(searchQuery(req.body))
        .populate("author", AUTHOR_FIELDS)
        .sort({ publishedAt: -1 })
        .select("blog_id title desc banner activity tags publishedAt -_id")
        .skip((page - 1) * maxLimit)
        .limit(maxLimit);
    res.status(200).json({ blogs });
}));

app.post("/search-blogs-count", route(async (req, res) => {
    res.status(200).json({ totalDocs: await Blog.countDocuments(searchQuery(req.body)) });
}));

app.post("/search-users", route(async (req, res) => {
    const q = safeRegex(req.body.query);
    const users = await User.find({ $or: [{ "personal_info.username": q }, { "personal_info.fullName": q }] })
        .limit(50)
        .select("personal_info.fullName personal_info.username personal_info.profile_img -_id");
    res.status(200).json({ users });
}));

// Email is private: included only when the signed-in user asks for their own profile.
app.post("/get-profile", route(async (req, res) => {
    const user = await User.findOne({ "personal_info.username": str(req.body.username) }).select("-personal_info.password -google_auth -updatedAt -blogs -following -bookmarks");
    if (user && String(user._id) !== String(readUserId(req))) user.personal_info.email = undefined;
    res.status(200).json(user);
}));

// Drafts (and edit mode) are only returned to their author. Reads are counted
// only for published posts opened normally.
app.post("/get-blog", route(async (req, res) => {
    const { blog_id, mode } = req.body;
    const blog = await Blog.findOne({ blog_id: str(blog_id) })
        .populate("author", "personal_info.fullName personal_info.username personal_info.profile_img")
        .select("title desc content banner activity publishedAt blog_id tags draft");
    if (!blog) throw new HttpError(404, "Blog not found");

    if (blog.draft || mode === "edit") {
        const userId = readUserId(req);
        if (!userId || String(blog.author._id) !== String(userId)) throw new HttpError(403, "You cannot access draft blog");
    } else {
        await Promise.all([
            Blog.updateOne({ _id: blog._id }, { $inc: { "activity.total_reads": 1 } }),
            User.updateOne({ _id: blog.author._id }, { $inc: { "account_info.total_reads": 1 } })
        ]);
        blog.activity.total_reads += 1;
    }
    res.status(200).json({ blog });
}));

// ---------- Blogs: writing ----------

const DAY = 24 * 60 * 60 * 1000;
// Counts links in a post's blocks (inline <a> tags, link tools and embeds).
const countLinks = content =>
    (content.blocks || []).reduce((n, b) => {
        const text = JSON.stringify(b.data || {});
        return n + (text.match(/<a\s/gi) || []).length + (["linkTool", "embed"].includes(b.type) ? 1 : 0);
    }, 0);

// Anti-spam rules for publishing. New accounts (under 7 days) can publish 3
// posts a day with at most 5 links each; everyone else 10 posts a day.
async function checkPublishingLimits(authorId, content, editingId) {
    const user = await User.findById(authorId).select("joinedAt");
    if (!user) throw new HttpError(404, "User not found");
    const isNew = Date.now() - new Date(user.joinedAt).getTime() < 7 * DAY;
    if (isNew && countLinks(content) > 5) {
        throw new HttpError(403, "New accounts can include up to 5 links in a post. Remove some links and try again.");
    }
    const recent = await Blog.countDocuments({
        author: authorId,
        draft: false,
        publishedAt: { $gte: new Date(Date.now() - DAY) },
        ...(editingId && { blog_id: { $ne: editingId } })
    });
    if (recent >= (isNew ? 3 : 10)) throw new HttpError(429, "You've reached today's publishing limit. Please try again tomorrow.");
}

app.post("/create-blog", verifyJWT, route(async (req, res) => {
    const authorId = req.user;
    const title = str(req.body.title).trim();
    const desc = str(req.body.desc);
    const banner = str(req.body.banner);
    const content = req.body.content && Array.isArray(req.body.content.blocks) ? req.body.content : { blocks: [] };
    const draft = Boolean(req.body.draft);
    const id = str(req.body.id);
    let tags = Array.isArray(req.body.tags) ? req.body.tags.filter(t => typeof t === "string").map(t => t.toLowerCase().trim()).filter(Boolean) : [];

    if (!title.length) throw new HttpError(403, "You must provide a title");
    if (!draft) {
        if (!desc.length || desc.length > 200) throw new HttpError(403, "You must provide blog description under 200 characters ");
        if (!banner.length) throw new HttpError(403, "You must provide a blog banner to publish it");
        if (!content.blocks.length) throw new HttpError(403, "There must be some blog content to publish it");
        if (!tags.length || tags.length > 10) throw new HttpError(403, "Provide tags inorder to publish the blog, Maximum 10");
    }
    tags = [...new Set(tags)].slice(0, 10);
    if (!draft) await checkPublishingLimits(authorId, content, id);

    if (id) {
        // Editing: only the author may change a post.
        const existing = await Blog.findOne({ blog_id: id }).select("author draft");
        if (!existing) throw new HttpError(404, "Blog not found");
        if (String(existing.author) !== String(authorId)) throw new HttpError(403, "You can only edit your own blogs");
        await Blog.updateOne({ _id: existing._id }, { title, desc, banner, content, tags, draft });
        // A draft being published (or unpublished) changes the author's post count.
        if (existing.draft !== draft) {
            await User.updateOne({ _id: authorId }, { $inc: { "account_info.total_posts": draft ? -1 : 1 } });
        }
        return res.status(200).json({ id });
    }

    const blogId = title.replace(/[^a-zA-Z0-9]/g, " ").replace(/\s+/g, "-").trim() + nanoid();
    const blog = await Blog.create({ title, desc, banner, content, tags, author: authorId, blog_id: blogId, draft });
    await User.updateOne({ _id: authorId }, { $inc: { "account_info.total_posts": draft ? 0 : 1 }, $push: { blogs: blog._id } });
    res.status(200).json({ id: blog.blog_id });
}));

app.post("/delete-blog", verifyJWT, route(async (req, res) => {
    const blog = await Blog.findOne({ blog_id: str(req.body.blog_id) });
    if (!blog) throw new HttpError(404, "Blog not found");
    if (String(blog.author) !== String(req.user)) throw new HttpError(403, "You can only delete your own blogs");
    await blog.deleteOne();
    await Promise.all([
        Notification.deleteMany({ blog: blog._id }),
        Comment.deleteMany({ blog_id: blog._id }),
        User.updateOne({ _id: req.user }, { $pull: { blogs: blog._id }, $inc: { "account_info.total_posts": blog.draft ? 0 : -1 } })
    ]);
    res.status(200).json({ status: "done" });
}));

// ---------- Likes ----------

// The server decides like/unlike from what's stored, not from the client.
app.post("/like-blog", verifyJWT, route(async (req, res) => {
    const { _id } = req.body;
    if (!isId(_id)) throw new HttpError(404, "Blog not found");
    const blog = await Blog.findOne({ _id, draft: false }).select("author");
    if (!blog) throw new HttpError(404, "Blog not found");

    const removed = await Notification.findOneAndDelete({ user: req.user, blog: _id, type: "like" });
    if (removed) {
        await Blog.updateOne({ _id }, { $inc: { "activity.total_likes": -1 } });
        return res.status(200).json({ liked_by_user: false });
    }
    await Notification.create({ type: "like", blog: _id, notification_for: blog.author, user: req.user });
    await Blog.updateOne({ _id }, { $inc: { "activity.total_likes": 1 } });
    res.status(200).json({ liked_by_user: true });
}));

app.post("/isliked-by-user", verifyJWT, route(async (req, res) => {
    const result = isId(req.body._id) ? await Notification.exists({ user: req.user, type: "like", blog: req.body._id }) : null;
    res.status(200).json({ result });
}));

// ---------- Comments ----------

app.post("/add-comment", verifyJWT, route(async (req, res) => {
    const { _id, replying_to, notification_id } = req.body;
    const comment = str(req.body.comment).trim().slice(0, 1000);
    if (!comment.length) throw new HttpError(403, "Write something to leave a comment");
    if (!isId(_id)) throw new HttpError(404, "Blog not found");
    const blog = await Blog.findOne({ _id, draft: false }).select("author");
    if (!blog) throw new HttpError(404, "Blog not found");

    let parent = null;
    if (replying_to) {
        if (!isId(replying_to)) throw new HttpError(404, "Comment not found");
        parent = await Comment.findOne({ _id: replying_to, blog_id: _id });
        if (!parent) throw new HttpError(404, "Comment not found");
    }

    const commentFile = await Comment.create({
        blog_id: _id,
        blog_author: blog.author,
        comment,
        commented_by: req.user,
        ...(parent && { parent: parent._id, isReply: true })
    });

    await Blog.updateOne({ _id }, { $push: { comments: commentFile._id }, $inc: { "activity.total_comments": 1, "activity.total_parent_comments": parent ? 0 : 1 } });

    const notificationObj = { type: parent ? "reply" : "comment", blog: _id, notification_for: blog.author, user: req.user, comment: commentFile._id };
    if (parent) {
        notificationObj.replied_on_comment = parent._id;
        notificationObj.notification_for = parent.commented_by;
        await Comment.updateOne({ _id: parent._id }, { $push: { children: commentFile._id } });
        // Replying from the notifications page links the reply to that notification (own notifications only).
        if (isId(notification_id)) await Notification.updateOne({ _id: notification_id, notification_for: req.user }, { reply: commentFile._id });
    }
    await Notification.create(notificationObj);

    const { commentedAt, children } = commentFile;
    res.status(200).json({ comment: commentFile.comment, commentedAt, _id: commentFile._id, user_id: req.user, children });
}));

app.post("/get-blog-comments", route(async (req, res) => {
    if (!isId(req.body.blog_id)) return res.status(200).json([]);
    const comments = await Comment.find({ blog_id: req.body.blog_id, isReply: false })
        .populate("commented_by", "personal_info.username personal_info.fullName personal_info.profile_img")
        .skip(Math.max(0, parseInt(req.body.skip, 10) || 0))
        .limit(5)
        .sort({ commentedAt: -1 });
    res.status(200).json(comments);
}));

app.post("/get-replies", route(async (req, res) => {
    if (!isId(req.body._id)) throw new HttpError(404, "Comment not found");
    const doc = await Comment.findOne({ _id: req.body._id })
        .populate({
            path: "children",
            options: { limit: 5, skip: Math.max(0, parseInt(req.body.skip, 10) || 0), sort: { commentedAt: -1 } },
            populate: { path: "commented_by", select: "personal_info.profile_img personal_info.fullName personal_info.username" },
            select: "-blog_id -updatedAt"
        })
        .select("children");
    if (!doc) throw new HttpError(404, "Comment not found");
    res.status(200).json({ replies: doc.children });
}));

// Deletes a comment and its whole reply thread, keeping counters in sync.
async function deleteCommentTree(id) {
    const comment = await Comment.findOneAndDelete({ _id: id });
    if (!comment) return;
    if (comment.parent) await Comment.updateOne({ _id: comment.parent }, { $pull: { children: id } });
    await Notification.deleteOne({ comment: id });
    await Notification.updateOne({ reply: id }, { $unset: { reply: 1 } });
    await Blog.updateOne(
        { _id: comment.blog_id },
        { $pull: { comments: id }, $inc: { "activity.total_comments": -1, "activity.total_parent_comments": comment.parent ? 0 : -1 } }
    );
    for (const child of comment.children) await deleteCommentTree(child);
}

app.post("/delete-comment", verifyJWT, route(async (req, res) => {
    if (!isId(req.body._id)) throw new HttpError(404, "Comment not found");
    const comment = await Comment.findOne({ _id: req.body._id }).select("commented_by blog_author");
    if (!comment) throw new HttpError(404, "Comment not found");
    if (String(comment.commented_by) !== String(req.user) && String(comment.blog_author) !== String(req.user)) {
        throw new HttpError(403, "You cannot delete this comment");
    }
    await deleteCommentTree(comment._id);
    res.status(200).json({ status: "Done" });
}));

// ---------- Notifications ----------

app.get("/new-notification", verifyJWT, route(async (req, res) => {
    const result = await Notification.exists({ notification_for: req.user, seen: false, user: { $ne: req.user } });
    res.status(200).json({ new_notification_available: Boolean(result) });
}));

app.post("/notifications", verifyJWT, route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = 10;
    const findQuery = { notification_for: req.user, user: { $ne: req.user } };
    if (req.body.filter && req.body.filter !== "all") findQuery.type = str(req.body.filter);
    const skipDocs = Math.max(0, (page - 1) * maxLimit - (parseInt(req.body.deletedDocCount, 10) || 0));

    const notifications = await Notification.find(findQuery)
        .skip(skipDocs)
        .limit(maxLimit)
        .populate("blog", "title blog_id")
        .populate("user", "personal_info.fullName personal_info.username personal_info.profile_img")
        .populate("comment", "comment")
        .populate("replied_on_comment", "comment")
        .populate("reply", "comment")
        .sort({ createdAt: -1 })
        .select("createdAt type seen reply ");
    // Mark exactly the ones returned as seen.
    await Notification.updateMany({ _id: { $in: notifications.map(n => n._id) } }, { seen: true });
    res.status(200).json({ notifications });
}));

app.post("/all-notifications-count", verifyJWT, route(async (req, res) => {
    const findQuery = { notification_for: req.user, user: { $ne: req.user } };
    if (req.body.filter && req.body.filter !== "all") findQuery.type = str(req.body.filter);
    res.status(200).json({ totalDocs: await Notification.countDocuments(findQuery) });
}));

// ---------- Dashboard ----------

app.post("/user-written-blogs", verifyJWT, route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = 5;
    const skipDocs = Math.max(0, (page - 1) * maxLimit - (parseInt(req.body.deletedDocCount, 10) || 0));
    const blogs = await Blog.find({ author: req.user, draft: Boolean(req.body.draft), title: safeRegex(req.body.query) })
        .skip(skipDocs)
        .limit(maxLimit)
        .sort({ publishedAt: -1 })
        .select("title banner publishedAt blog_id activity desc draft -_id ");
    res.status(200).json({ blogs });
}));

app.post("/user-written-blogs-count", verifyJWT, route(async (req, res) => {
    res.status(200).json({ totalDocs: await Blog.countDocuments({ author: req.user, draft: Boolean(req.body.draft), title: safeRegex(req.body.query) }) });
}));

// ---------- Profile ----------

app.post("/update-profile-img", verifyJWT, route(async (req, res) => {
    const url = str(req.body.url);
    // Only images uploaded to this app's bucket.
    if (!/^https:\/\/blogging-website-project\.s3\.[a-z0-9-]+\.amazonaws\.com\//.test(url)) throw new HttpError(403, "Invalid image url");
    await User.updateOne({ _id: req.user }, { "personal_info.profile_img": url });
    res.status(200).json({ profile_img: url });
}));

app.post("/update-profile", verifyJWT, route(async (req, res) => {
    const username = str(req.body.username).trim();
    const bio = str(req.body.bio);
    const social_links = req.body.social_links && typeof req.body.social_links === "object" ? req.body.social_links : {};
    if (username.length < 3) throw new HttpError(403, "Username should be atleast 3 letter long");
    if (!/^[a-zA-Z0-9._-]+$/.test(username)) throw new HttpError(403, "Username can only contain letters, numbers, dots, dashes and underscores");
    if (bio.length > 150) throw new HttpError(403, "Bio should not be more than 150 characters");

    const allowed = ["youtube", "instagram", "facebook", "twitter", "github", "website"];
    const links = {};
    for (const key of allowed) {
        const value = str(social_links[key]).trim();
        if (!value) {
            links[key] = "";
            continue;
        }
        let url;
        try {
            url = new URL(value);
        } catch {
            throw new HttpError(403, "You must provide full social links with http(s) included");
        }
        if (!["http:", "https:"].includes(url.protocol)) throw new HttpError(403, `${key} link is invalid`);
        if (key !== "website" && !url.hostname.includes(`${key}.com`)) throw new HttpError(403, `${key} link is invalid you must enter a full link`);
        links[key] = value;
    }

    try {
        await User.updateOne({ _id: req.user }, { "personal_info.username": username, "personal_info.bio": bio, social_links: links }, { runValidators: true });
    } catch (err) {
        if (err.code === 11000) throw new HttpError(409, "Username is already taken");
        throw err;
    }
    res.status(200).json({ username });
}));

// ---------- Topics ----------

// Most used tags across published posts, for the topic chips.
app.get("/popular-tags", route(async (_req, res) => {
    const tags = await Blog.aggregate([
        { $match: { draft: false } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 12 }
    ]);
    res.status(200).json({ tags: tags.map(t => t._id) });
}));

// ---------- Following ----------

app.post("/follow-user", verifyJWT, route(async (req, res) => {
    const target = await User.findOne({ "personal_info.username": str(req.body.username) }).select("_id");
    if (!target) throw new HttpError(404, "User not found");
    if (String(target._id) === String(req.user)) throw new HttpError(403, "You can't follow yourself");

    // Toggle, decided from what's stored. The filter makes each step idempotent.
    const unfollowed = await User.updateOne({ _id: req.user, following: target._id }, { $pull: { following: target._id } });
    if (unfollowed.modifiedCount) {
        const t = await User.findOneAndUpdate({ _id: target._id }, { $inc: { "account_info.total_followers": -1 } }, { new: true }).select("account_info.total_followers");
        return res.status(200).json({ following: false, total_followers: Math.max(0, t.account_info.total_followers) });
    }
    await User.updateOne({ _id: req.user, following: { $ne: target._id } }, { $push: { following: { $each: [target._id], $position: 0 } } });
    const t = await User.findOneAndUpdate({ _id: target._id }, { $inc: { "account_info.total_followers": 1 } }, { new: true }).select("account_info.total_followers");
    res.status(200).json({ following: true, total_followers: t.account_info.total_followers });
}));

app.post("/follow-status", verifyJWT, route(async (req, res) => {
    const target = await User.findOne({ "personal_info.username": str(req.body.username) }).select("_id");
    const following = target ? Boolean(await User.exists({ _id: req.user, following: target._id })) : false;
    res.status(200).json({ following });
}));

// Posts from writers the signed-in user follows. Same shape as /latest-blogs.
async function followingQuery(userId) {
    const me = await User.findById(userId).select("following");
    return { draft: false, author: { $in: me?.following || [] } };
}

app.post("/following-blogs", verifyJWT, route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = 5;
    const blogs = await Blog.find(await followingQuery(req.user))
        .populate("author", AUTHOR_FIELDS)
        .sort({ publishedAt: -1 })
        .select("blog_id title desc banner activity tags publishedAt -_id")
        .skip((page - 1) * maxLimit)
        .limit(maxLimit);
    res.status(200).json({ blogs });
}));

app.post("/following-blogs-count", verifyJWT, route(async (req, res) => {
    res.status(200).json({ totalDocs: await Blog.countDocuments(await followingQuery(req.user)) });
}));

// ---------- Bookmarks ----------

app.post("/bookmark-blog", verifyJWT, route(async (req, res) => {
    const blog = await Blog.findOne({ blog_id: str(req.body.blog_id), draft: false }).select("_id");
    if (!blog) throw new HttpError(404, "Blog not found");
    const removed = await User.updateOne({ _id: req.user, bookmarks: blog._id }, { $pull: { bookmarks: blog._id } });
    if (removed.modifiedCount) return res.status(200).json({ bookmarked: false });
    await User.updateOne({ _id: req.user, bookmarks: { $ne: blog._id } }, { $push: { bookmarks: { $each: [blog._id], $position: 0, $slice: 500 } } });
    res.status(200).json({ bookmarked: true });
}));

app.post("/bookmark-status", verifyJWT, route(async (req, res) => {
    const blog = await Blog.findOne({ blog_id: str(req.body.blog_id) }).select("_id");
    const bookmarked = blog ? Boolean(await User.exists({ _id: req.user, bookmarks: blog._id })) : false;
    res.status(200).json({ bookmarked });
}));

// Saved posts, most recently saved first. Same shape as /latest-blogs.
app.post("/bookmarked-blogs", verifyJWT, route(async (req, res) => {
    const page = Math.max(1, parseInt(req.body.page, 10) || 1);
    const maxLimit = 5;
    const me = await User.findById(req.user).select("bookmarks");
    const ids = (me?.bookmarks || []).slice((page - 1) * maxLimit, page * maxLimit);
    const found = await Blog.find({ _id: { $in: ids }, draft: false })
        .populate("author", AUTHOR_FIELDS)
        .select("blog_id title desc banner activity tags publishedAt");
    const byId = new Map(found.map(b => [String(b._id), b]));
    const blogs = ids.map(id => byId.get(String(id))).filter(Boolean).map(b => {
        const { _id, ...rest } = b.toObject();
        return rest;
    });
    res.status(200).json({ blogs });
}));

app.post("/bookmarked-blogs-count", verifyJWT, route(async (req, res) => {
    const me = await User.findById(req.user).select("bookmarks");
    res.status(200).json({ totalDocs: await Blog.countDocuments({ _id: { $in: me?.bookmarks || [] }, draft: false }) });
}));

// ---------- Sharing: link previews and RSS ----------

const siteUrl = req => process.env.URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
const plain = html => String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const xml = s => String(s || "").replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

// Title, description and image for one published post. Used by the edge
// function that gives crawlers (LinkedIn, WhatsApp, X) a proper preview.
// Unlike /get-blog it doesn't count a read.
app.get("/blog-meta/:blog_id", route(async (req, res) => {
    const blog = await Blog.findOne({ blog_id: str(req.params.blog_id), draft: false })
        .populate("author", "personal_info.fullName personal_info.username -_id")
        .select("title desc banner publishedAt tags -_id");
    if (!blog) throw new HttpError(404, "Blog not found");
    res.set("Cache-Control", "public, max-age=300");
    res.status(200).json({
        title: blog.title,
        desc: blog.desc,
        banner: blog.banner,
        publishedAt: blog.publishedAt,
        tags: blog.tags,
        author: blog.author?.personal_info?.fullName || blog.author?.personal_info?.username || ""
    });
}));

app.get("/rss", route(async (req, res) => {
    const base = siteUrl(req);
    const blogs = await Blog.find({ draft: false })
        .populate("author", "personal_info.fullName -_id")
        .sort({ publishedAt: -1 })
        .select("blog_id title desc publishedAt tags -_id")
        .limit(20);
    const items = blogs
        .map(b => {
            const link = `${base}/blog/${encodeURIComponent(b.blog_id)}`;
            return `<item><title>${xml(b.title)}</title><link>${xml(link)}</link><guid isPermaLink="true">${xml(link)}</guid><pubDate>${new Date(b.publishedAt).toUTCString()}</pubDate><dc:creator>${xml(b.author?.personal_info?.fullName)}</dc:creator>${(b.tags || []).map(t => `<category>${xml(t)}</category>`).join("")}<description>${xml(plain(b.desc))}</description></item>`;
        })
        .join("");
    res.set("Content-Type", "application/rss+xml; charset=utf-8");
    res.set("Cache-Control", "public, max-age=600");
    res.send(
        `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Blogspace</title><link>${xml(base)}</link><atom:link href="${xml(base)}/rss.xml" rel="self" type="application/rss+xml"/><description>Latest stories on Blogspace</description><language>en</language>${items}</channel></rss>`
    );
}));

// ---------- Errors ----------

app.use((_req, _res, next) => next(new HttpError(404, "Not found")));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    if (status >= 500 && !(err instanceof HttpError)) console.error(err);
    res.status(status).json({ error: status >= 500 && !(err instanceof HttpError) ? "Something went wrong. Please try again." : err.message });
});

export default app;
