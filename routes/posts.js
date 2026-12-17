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
    cb(null, `post-${req.user.id}-${Date.now()}${ext}`);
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

// Get home feed posts
router.get('/', optionalAuth, (req, res) => {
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
      ORDER BY p.created_at DESC, p.id DESC
    `)
    .all(currentUserId);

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

  res.json({ posts: postsWithComments });
});

// Create a new post
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  try {
    const content = (req.body.content || '').trim();
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    if (!content && !imageUrl) {
      return res.status(400).json({ error: 'Post must have text content or an image.' });
    }
    if (content.length > 1000) {
      return res.status(400).json({ error: 'Post content cannot exceed 1000 characters.' });
    }

    const result = db
      .prepare('INSERT INTO posts (user_id, content, image_url) VALUES (?, ?, ?)')
      .run(req.user.id, content, imageUrl);

    const post = db
      .prepare(`
        SELECT p.id, p.user_id, p.content, p.image_url, p.created_at, u.username, u.avatar_url
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
      `)
      .get(result.lastInsertRowid);

    res.status(201).json({
      post: {
        ...post,
        like_count: 0,
        comment_count: 0,
        liked_by_me: false,
        comments: []
      }
    });
  } catch (err) {
    console.error('Create post error:', err);
    res.status(500).json({ error: 'Failed to create post.' });
  }
});

// Delete own post
router.delete('/:id', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId);

  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }
  if (post.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own posts.' });
  }

  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);
  res.json({ message: 'Post deleted successfully.' });
});

// Like or unlike a post
router.post('/:id/like', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const existing = db
    .prepare('SELECT id FROM likes WHERE post_id = ? AND user_id = ?')
    .get(postId, req.user.id);

  let liked;
  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
    liked = false;
  } else {
    db.prepare('INSERT INTO likes (post_id, user_id) VALUES (?, ?)').run(postId, req.user.id);
    liked = true;
  }

  const likeCount = db.prepare('SELECT COUNT(*) AS count FROM likes WHERE post_id = ?').get(postId).count;
  res.json({ liked, like_count: likeCount });
});

// Add a comment to a post
router.post('/:id/comments', requireAuth, (req, res) => {
  const postId = Number(req.params.id);
  const content = (req.body.content || '').trim();

  if (!content) {
    return res.status(400).json({ error: 'Comment cannot be empty.' });
  }
  if (content.length > 500) {
    return res.status(400).json({ error: 'Comment cannot exceed 500 characters.' });
  }

  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
  if (!post) {
    return res.status(404).json({ error: 'Post not found.' });
  }

  const result = db
    .prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)')
    .run(postId, req.user.id, content);

  const comment = db
    .prepare(`
      SELECT c.id, c.post_id, c.user_id, c.content, c.created_at, u.username, u.avatar_url
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `)
    .get(result.lastInsertRowid);

  res.status(201).json({ comment });
});

// Delete own comment
router.delete('/comments/:commentId', requireAuth, (req, res) => {
  const commentId = Number(req.params.commentId);
  const comment = db.prepare('SELECT id, user_id FROM comments WHERE id = ?').get(commentId);

  if (!comment) {
    return res.status(404).json({ error: 'Comment not found.' });
  }
  if (comment.user_id !== req.user.id) {
    return res.status(403).json({ error: 'You can only delete your own comments.' });
  }

  db.prepare('DELETE FROM comments WHERE id = ?').run(commentId);
  res.json({ message: 'Comment deleted successfully.' });
});

module.exports = router;
