const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new DatabaseSync(dbPath);

// Enable foreign keys
db.exec('PRAGMA foreign_keys = ON;');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    bio TEXT DEFAULT '',
    avatar_url TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(post_id, user_id),
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS followers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

function seedDatabase() {
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0) return;

  const passwordHash = bcrypt.hashSync('password123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (username, email, password_hash, bio, avatar_url) VALUES (?, ?, ?, ?, ?)'
  );

  const alex = insertUser.run(
    'alex_dev',
    'alex@connecthub.dev',
    passwordHash,
    'Full-stack developer building cool web apps. Coffee & code!',
    'https://api.dicebear.com/9.x/avataaars/svg?seed=alex'
  );
  const sarah = insertUser.run(
    'sarah_design',
    'sarah@connecthub.dev',
    passwordHash,
    'UI/UX Designer | Minimalist | Exploring modern web aesthetics.',
    'https://api.dicebear.com/9.x/avataaars/svg?seed=sarah'
  );
  const mike = insertUser.run(
    'mike_travel',
    'mike@connecthub.dev',
    passwordHash,
    'Weekend hiker & photographer. Sharing moments from around the world.',
    'https://api.dicebear.com/9.x/avataaars/svg?seed=mike'
  );

  const insertPost = db.prepare(
    'INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)'
  );

  const p1 = insertPost.run(
    alex.lastInsertRowid,
    'Just launched ConnectHub! Excited to share my CodeAlpha Full Stack Internship Task 2 project with everyone.',
    ''
  );
  const p2 = insertPost.run(
    sarah.lastInsertRowid,
    'Clean typography and generous whitespace make every interface feel effortless. What is your favorite design principle?',
    ''
  );
  const p3 = insertPost.run(
    mike.lastInsertRowid,
    'Morning view from the ridge trail. Nothing beats fresh mountain air before starting the week!',
    ''
  );

  const insertComment = db.prepare(
    'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)'
  );
  insertComment.run(p1.lastInsertRowid, sarah.lastInsertRowid, 'Looks super clean, Alex! Congrats on the launch.');
  insertComment.run(p1.lastInsertRowid, mike.lastInsertRowid, 'Awesome work! Excited to test it out.');
  insertComment.run(p2.lastInsertRowid, alex.lastInsertRowid, 'Consistency and clear visual hierarchy are my top two!');

  const insertLike = db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)');
  insertLike.run(p1.lastInsertRowid, sarah.lastInsertRowid);
  insertLike.run(p1.lastInsertRowid, mike.lastInsertRowid);
  insertLike.run(p2.lastInsertRowid, alex.lastInsertRowid);
  insertLike.run(p3.lastInsertRowid, alex.lastInsertRowid);

  const insertFollow = db.prepare('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)');
  insertFollow.run(alex.lastInsertRowid, sarah.lastInsertRowid);
  insertFollow.run(alex.lastInsertRowid, mike.lastInsertRowid);
  insertFollow.run(sarah.lastInsertRowid, alex.lastInsertRowid);
  insertFollow.run(mike.lastInsertRowid, alex.lastInsertRowid);
}

seedDatabase();

module.exports = db;
