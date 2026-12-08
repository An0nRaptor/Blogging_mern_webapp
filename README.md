# Blogspace

A full-stack blogging platform: write rich posts with a block-based editor, save drafts, publish with tags, and discuss through likes, comments and nested replies with real-time notifications.

**Live demo:** https://blogging-mern-webapp.netlify.app. Use **Try the demo account** on the sign-in page, or sign up.

## Features

- **Editorial design**: lead story, numbered trending list and topic chips; Newsreader headlines, Source Serif 4 for reading and Inter for the interface; light and dark themes
- **Reading**: progress bar, an "On this page" table of contents, highlighted code blocks with a copy button, read time, and "More from" the author
- **Bookmarks**: save stories to a personal reading list
- **Following**: follow writers and read their posts in a Following feed; follower counts on profiles
- **Sharing**: per-post link previews for LinkedIn, WhatsApp and X (edge function), an RSS feed at `/rss.xml`, and copy-link / LinkedIn / X share buttons
- Rich-text editor (Editor.js): headings, lists, quotes, code, embeds and images
- Drafts, publishing with tags, and a dashboard to manage published posts and drafts with read/like/comment stats
- Search across story titles, descriptions, tags and writers
- Likes, comments and nested replies, with a notifications inbox (likes, comments, replies)
- Profiles with bio and social links; email/password and Google sign-in (Firebase)

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, React Router, Tailwind CSS, shadcn/ui (Radix), lucide icons, Vite |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt |
| Data & media | MongoDB Atlas; images uploaded straight to AWS S3 via signed URLs |
| Hosting | One Netlify site: static frontend + the Express API as a Netlify Function at `/api/*` |

## Security

- Only a post's author can edit, publish or delete it; drafts are only served to their author
- Likes are toggled server-side (counts can't be inflated); search input is escaped
- Spam protection: a hidden sign-up field that only bots fill in; new accounts (under 7 days) can publish 3 posts a day with at most 5 links each, everyone else 10 a day
- Bookmarks and the list of followed writers are private to their owner
- Upload URLs require login; profile images must come from the app's own bucket
- JWTs expire after 7 days; emails are only returned to their owner
- No secrets in the repo: credentials live in Netlify environment variables, and Google sign-in is verified with the public Firebase project id (no service-account key)

## Performance

- Writer-only pages (editor, dashboard, settings) and Firebase are lazy-loaded, so readers download about half the JavaScript
- SVG icons instead of an icon font pack (CSS went from 595 KB to 33 KB)

## Running locally

```bash
npm --prefix server install && npm --prefix client install
# server/.env: DB_LOCATION, SECRECT_ACCESS_KEY, AWS_ACCESS_KEY, AWS_SECRET_ACCESS_KEY
node server/server.js          # API on :3000
npm --prefix client run dev    # app on :5173 (proxies /api to :3000)
```

## Project structure

```
client/                 React app (Vite)
server/app.js           Express API
server/Schema/          Mongoose models: User, Blog, Comment, Notification
server/functions/api.js Express wrapped as a Netlify Function
netlify/edge-functions/og.js  Link previews for crawlers on /blog/*
netlify.toml            Build, functions and redirects
```
