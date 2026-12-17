async function loadProfile() {
  const params = new URLSearchParams(window.location.search);
  const currentUser = getUser();
  const username = params.get('username') || (currentUser ? currentUser.username : null);

  if (!username) {
    window.location.href = '/login.html';
    return;
  }

  const headerEl = document.getElementById('profileHeader');
  const postsEl = document.getElementById('profilePosts');
  const editCard = document.getElementById('editProfileCard');

  try {
    const { user, posts } = await apiFetch(`/api/users/${encodeURIComponent(username)}`);
    const isOwnProfile = currentUser && currentUser.id === user.id;

    headerEl.innerHTML = `
      <div class="profile-header">
        <div class="profile-info">
          <img src="${escapeHtml(user.avatar_url)}" alt="${escapeHtml(user.username)}" class="avatar-lg" />
          <div>
            <h2>@${escapeHtml(user.username)}</h2>
            <p style="color: var(--muted); margin-top: 0.2rem;">${escapeHtml(user.bio || 'No bio yet.')}</p>
            <div class="profile-stats">
              <span><strong>${posts.length}</strong> Posts</span>
              <span><strong id="followersCount">${user.followers_count}</strong> Followers</span>
              <span><strong>${user.following_count}</strong> Following</span>
            </div>
          </div>
        </div>
        <div>
          ${
            isOwnProfile
              ? `<button id="toggleEditBtn" class="btn btn-outline">Edit Profile</button>`
              : currentUser
              ? `<button id="followBtn" class="btn ${user.is_following ? 'btn-outline' : 'btn-primary'}">
                  ${user.is_following ? 'Unfollow' : 'Follow'}
                </button>`
              : `<a href="/login.html" class="btn btn-primary">Log in to Follow</a>`
          }
        </div>
      </div>
    `;

    if (isOwnProfile) {
      document.getElementById('bioInput').value = user.bio || '';
      document.getElementById('toggleEditBtn').addEventListener('click', () => {
        editCard.style.display = editCard.style.display === 'none' ? 'block' : 'none';
      });
    } else {
      editCard.style.display = 'none';
    }

    const followBtn = document.getElementById('followBtn');
    if (followBtn) {
      followBtn.addEventListener('click', async () => {
        try {
          const res = await apiFetch(`/api/users/${user.id}/follow`, { method: 'POST' });
          followBtn.textContent = res.following ? 'Unfollow' : 'Follow';
          followBtn.className = `btn ${res.following ? 'btn-outline' : 'btn-primary'}`;
          document.getElementById('followersCount').textContent = res.followers_count;
          showToast(res.following ? `Following @${user.username}` : `Unfollowed @${user.username}`);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    }

    postsEl.innerHTML = '';
    if (posts.length === 0) {
      postsEl.innerHTML = '<div class="card empty-state">No posts yet.</div>';
    } else {
      posts.forEach((post) => {
        postsEl.appendChild(renderPostCard(post, currentUser, loadProfile));
      });
    }
  } catch (err) {
    headerEl.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const editForm = document.getElementById('editProfileForm');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bio = document.getElementById('bioInput').value.trim();
      const avatarFile = document.getElementById('avatarInput').files[0];

      const formData = new FormData();
      formData.append('bio', bio);
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      try {
        const { user } = await apiFetch('/api/users/profile', {
          method: 'PUT',
          body: formData
        });
        setUser(user);
        renderNavbar();
        document.getElementById('editProfileCard').style.display = 'none';
        showToast('Profile updated!');
        loadProfile();
      } catch (err) {
        showToast(err.message, true);
      }
    });
  }

  loadProfile();
});
