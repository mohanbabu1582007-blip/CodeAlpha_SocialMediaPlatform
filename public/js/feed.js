function renderPostCard(post, currentUser, onReload) {
  const isOwner = currentUser && currentUser.id === post.user_id;

  const commentsHtml = post.comments
    .map((c) => {
      const canDeleteComment = currentUser && currentUser.id === c.user_id;
      return `
        <div class="comment-item">
          <div class="comment-body">
            <img src="${escapeHtml(c.avatar_url)}" alt="${escapeHtml(c.username)}" class="avatar-sm" />
            <div>
              <a href="/profile.html?username=${encodeURIComponent(c.username)}" class="post-author-name">@${escapeHtml(c.username)}</a>
              <span> ${escapeHtml(c.content)}</span>
              <div class="post-time">${formatDate(c.created_at)}</div>
            </div>
          </div>
          ${
            canDeleteComment
              ? `<button class="btn btn-danger delete-comment-btn" data-comment-id="${c.id}">Delete</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const card = document.createElement('article');
  card.className = 'card';
  card.innerHTML = `
    <div class="post-header">
      <a href="/profile.html?username=${encodeURIComponent(post.username)}" class="post-author">
        <img src="${escapeHtml(post.avatar_url)}" alt="${escapeHtml(post.username)}" class="avatar-md" />
        <div>
          <div class="post-author-name">@${escapeHtml(post.username)}</div>
          <div class="post-time">${formatDate(post.created_at)}</div>
        </div>
      </a>
      ${isOwner ? `<button class="btn btn-danger delete-post-btn" data-post-id="${post.id}">Delete</button>` : ''}
    </div>

    ${post.content ? `<p class="post-content">${escapeHtml(post.content)}</p>` : ''}
    ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" alt="Post image" class="post-image" />` : ''}

    <div class="post-actions">
      <button class="action-btn like-btn ${post.liked_by_me ? 'liked' : ''}" data-post-id="${post.id}">
        <span>${post.liked_by_me ? '❤️' : '🤍'}</span>
        <span>${post.like_count} ${post.like_count === 1 ? 'Like' : 'Likes'}</span>
      </button>
      <span class="action-btn" style="cursor: default;">
        💬 ${post.comment_count} ${post.comment_count === 1 ? 'Comment' : 'Comments'}
      </span>
    </div>

    <div class="comments-section">
      ${commentsHtml}
      ${
        currentUser
          ? `
        <form class="comment-form" data-post-id="${post.id}">
          <input type="text" class="input" placeholder="Write a comment..." required maxlength="500" />
          <button type="submit" class="btn btn-primary btn-sm">Reply</button>
        </form>
      `
          : ''
      }
    </div>
  `;

  // Like/unlike handler
  const likeBtn = card.querySelector('.like-btn');
  likeBtn.addEventListener('click', async () => {
    if (!currentUser) {
      showToast('Please log in to like posts.', true);
      return;
    }
    try {
      await apiFetch(`/api/posts/${post.id}/like`, { method: 'POST' });
      onReload();
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // Delete post handler
  const deletePostBtn = card.querySelector('.delete-post-btn');
  if (deletePostBtn) {
    deletePostBtn.addEventListener('click', async () => {
      try {
        await apiFetch(`/api/posts/${post.id}`, { method: 'DELETE' });
        showToast('Post deleted');
        onReload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // Add comment handler
  const commentForm = card.querySelector('.comment-form');
  if (commentForm) {
    commentForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = commentForm.querySelector('input');
      const content = input.value.trim();
      if (!content) return;
      try {
        await apiFetch(`/api/posts/${post.id}/comments`, {
          method: 'POST',
          body: JSON.stringify({ content })
        });
        input.value = '';
        onReload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  // Delete comment handlers
  card.querySelectorAll('.delete-comment-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const commentId = btn.dataset.commentId;
      try {
        await apiFetch(`/api/posts/comments/${commentId}`, { method: 'DELETE' });
        showToast('Comment deleted');
        onReload();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  return card;
}

async function loadFeed() {
  const feedEl = document.getElementById('feedList');
  if (!feedEl) return;

  try {
    const { posts } = await apiFetch('/api/posts');
    const currentUser = getUser();
    feedEl.innerHTML = '';

    if (posts.length === 0) {
      feedEl.innerHTML = '<div class="card empty-state">No posts yet. Be the first to share something!</div>';
      return;
    }

    posts.forEach((post) => {
      feedEl.appendChild(renderPostCard(post, currentUser, loadFeed));
    });
  } catch (err) {
    feedEl.innerHTML = `<div class="card empty-state">${escapeHtml(err.message)}</div>`;
  }
}

async function loadDiscoverUsers() {
  const listEl = document.getElementById('discoverUsers');
  if (!listEl) return;

  try {
    const { users } = await apiFetch('/api/users');
    listEl.innerHTML = users
      .map(
        (u) => `
      <div class="user-list-item">
        <a href="/profile.html?username=${encodeURIComponent(u.username)}" class="post-author">
          <img src="${escapeHtml(u.avatar_url)}" alt="${escapeHtml(u.username)}" class="avatar-sm" />
          <div>
            <div class="post-author-name">@${escapeHtml(u.username)}</div>
            <div class="post-time">${escapeHtml((u.bio || '').slice(0, 36))}${(u.bio || '').length > 36 ? '...' : ''}</div>
          </div>
        </a>
        <a href="/profile.html?username=${encodeURIComponent(u.username)}" class="btn btn-outline btn-sm">View</a>
      </div>
    `
      )
      .join('');
  } catch (err) {
    listEl.innerHTML = `<p class="post-time">${escapeHtml(err.message)}</p>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const currentUser = getUser();
  const createPostCard = document.getElementById('createPostCard');
  const guestBanner = document.getElementById('guestBanner');

  if (currentUser) {
    if (createPostCard) createPostCard.style.display = 'block';
    if (guestBanner) guestBanner.style.display = 'none';
  } else {
    if (createPostCard) createPostCard.style.display = 'none';
    if (guestBanner) guestBanner.style.display = 'block';
  }

  const imageInput = document.getElementById('postImage');
  const imagePreview = document.getElementById('imagePreview');

  if (imageInput && imagePreview) {
    imageInput.addEventListener('change', () => {
      const file = imageInput.files[0];
      if (file) {
        imagePreview.src = URL.createObjectURL(file);
        imagePreview.style.display = 'block';
      } else {
        imagePreview.style.display = 'none';
      }
    });
  }

  const createPostForm = document.getElementById('createPostForm');
  if (createPostForm) {
    createPostForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = document.getElementById('postContent').value.trim();
      const file = imageInput.files[0];

      if (!content && !file) {
        showToast('Please write something or choose an image.', true);
        return;
      }

      const formData = new FormData();
      formData.append('content', content);
      if (file) {
        formData.append('image', file);
      }

      try {
        await apiFetch('/api/posts', {
          method: 'POST',
          body: formData
        });
        createPostForm.reset();
        imagePreview.style.display = 'none';
        showToast('Post published!');
        loadFeed();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  loadFeed();
  loadDiscoverUsers();
});
