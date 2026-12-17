const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `avatar-${req.user.id}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed.'));
    }
  }
});

// List users (with optional search query)
router.get('/', optionalAuth, (req, res) => {
  const q = (req.query.q || '').trim();
  let users;
  if (q) {
    users = db
      .prepare('SELECT id, username, bio, avatar_url, created_at FROM users WHERE username LIKE ? ORDER BY username ASC LIMIT 20')
      .all(`%${q}%`);
  } else {
    users = db
      .prepare('SELECT id, username, bio, avatar_url, created_at FROM users ORDER BY created_at DESC LIMIT 20')
      .all();
  }
  res.json({ users });
});

// Get user profile by username
router.get('/:username', optionalAuth, (req, res) => {
  const user = db
    .prepare('SELECT id, username, bio, avatar_url, created_at FROM users WHERE LOWER(username) = LOWER(?)')
    .get(req.params.username);

  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const followersCount = db
    .prepare('SELECT COUNT(*) AS count FROM followers WHERE following_id = ?')
    .get(user.id).count;

  const followingCount = db
    .prepare('SELECT COUNT(*) AS count FROM followers WHERE follower_id = ?')
    .get(user.id).count;

  const isFollowing = req.user
    ? Boolean(
        db
          .prepare('SELECT 1 FROM followers WHERE follower_id = ? AND following_id = ?')
          .get(req.user.id, user.id)
      )
    : false;

  const currentUserId = req.user ? req.user.id : -1;
  const posts = db
    .prepare(`
      SELECT
        p.id, p.user_id, p.content, p.image_url, p.created_at,
        u.username, u.avatar_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) AS comment_count,
        EXISTS(SELECT 1 FROM likes WHERE post_id = p.id AND user_id = ?) AS liked_by_me
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC, p.id DESC
    `)
    .all(currentUserId, user.id);

  const getComments = db.prepare(`
    SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username, u.avatar_url
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC, c.id ASC
  `);

  const postsWithComments = posts.map((post) => ({
    ...post,
    liked_by_me: Boolean(post.liked_by_me),
    comments: getComments.all(post.id)
  }));

  res.json({
    user: {
      ...user,
      followers_count: followersCount,
      following_count: followingCount,
      is_following: isFollowing
    },
    posts: postsWithComments
  });
});

// Update current user's profile (bio and/or avatar)
router.put('/profile', requireAuth, upload.single('avatar'), (req, res) => {
  try {
    const bio = typeof req.body.bio === 'string' ? req.body.bio.trim().slice(0, 200) : undefined;
    const current = db.prepare('SELECT bio, avatar_url FROM users WHERE id = ?').get(req.user.id);

    if (!current) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const newBio = bio !== undefined ? bio : current.bio;
    const newAvatar = req.file ? `/uploads/${req.file.filename}` : current.avatar_url;

    db.prepare('UPDATE users SET bio = ?, avatar_url = ? WHERE id = ?').run(newBio, newAvatar, req.user.id);

    const updated = db
      .prepare('SELECT id, username, email, bio, avatar_url, created_at FROM users WHERE id = ?')
      .get(req.user.id);

    res.json({ user: updated });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// Follow or unfollow a user
router.post('/:id/follow', requireAuth, (req, res) => {
  const targetId = Number(req.params.id);
  if (!Number.isInteger(targetId)) {
    return res.status(400).json({ error: 'Invalid user ID.' });
  }
  if (targetId === req.user.id) {
    return res.status(400).json({ error: 'You cannot follow yourself.' });
  }

  const targetUser = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
  if (!targetUser) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const existing = db
    .prepare('SELECT id FROM followers WHERE follower_id = ? AND following_id = ?')
    .get(req.user.id, targetId);

  let following;
  if (existing) {
    db.prepare('DELETE FROM followers WHERE id = ?').run(existing.id);
    following = false;
  } else {
    db.prepare('INSERT INTO followers (follower_id, following_id) VALUES (?, ?)').run(req.user.id, targetId);
    following = true;
  }

  const followersCount = db
    .prepare('SELECT COUNT(*) AS count FROM followers WHERE following_id = ?')
    .get(targetId).count;

  res.json({ following, followers_count: followersCount });
});

module.exports = router;
