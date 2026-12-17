# ConnectHub

A simple, beginner-friendly Social Media Platform built for **CodeAlpha Full Stack Development Internship – Task 2**.

## Tech Stack
- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** SQLite (`node:sqlite` built-in to Node.js)
- **Auth & Uploads:** `bcryptjs`, `jsonwebtoken`, `multer`

## Features
- **User Authentication:** Register, login, logout, and secure password hashing with `bcryptjs` + JWT.
- **User Profiles:** View any user's profile, edit your bio and profile picture, and see followers/following counts.
- **Posts:** Create text posts, upload images, view the home feed, and delete your own posts.
- **Comments:** Add comments under posts and delete your own comments.
- **Likes:** Like and unlike posts with live like counts.
- **Follow System:** Follow and unfollow other users.
- **Sample Data:** Automatically seeds 3 demo users, posts, comments, likes, and follows on first run.

## Setup & Run Instructions

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the server:**
   ```bash
   npm start
   ```

3. **Open in your browser:**
   Visit [http://localhost:3000](http://localhost:3000)

## Demo Account
- **Username:** `alex_dev`
- **Password:** `password123`

*(Other seeded accounts: `sarah_design` and `mike_travel`, same password `password123`.)*

## Project Structure
```
connecthub/
├── middleware/
│   └── auth.js          # JWT authentication middleware
├── public/
│   ├── css/style.css    # Responsive social media styles
│   ├── js/
│   │   ├── api.js       # Shared fetch & auth helpers
│   │   ├── navbar.js    # Dynamic navigation bar
│   │   ├── feed.js      # Home feed, posts, likes, comments
│   │   └── profile.js   # Profile view, edit, follow/unfollow
│   ├── index.html       # Home feed page
│   ├── login.html       # Login page
│   ├── register.html    # Registration page
│   └── profile.html     # User profile page
├── routes/
│   ├── auth.js          # Register, login, current user
│   ├── posts.js         # Feed, create/delete post, like, comments
│   └── users.js         # User list, profile, update, follow
├── uploads/             # Uploaded images (ignored by git)
├── db.js                # SQLite schema & sample data seeder
├── server.js            # Express server entry point
├── .env.example         # Example environment variables
├── .gitignore           # Excludes node_modules, .env, db, uploads
└── package.json
```
