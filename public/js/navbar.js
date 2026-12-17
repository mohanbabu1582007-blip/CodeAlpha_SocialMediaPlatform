function renderNavbar() {
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const user = getUser();

  nav.innerHTML = `
    <div class="nav-inner">
      <a href="/" class="brand">ConnectHub</a>
      <div class="nav-links">
        <a href="/" class="btn btn-outline btn-sm">Home</a>
        ${
          user
            ? `
          <a href="/profile.html?username=${encodeURIComponent(user.username)}" class="nav-user">
            <img src="${escapeHtml(user.avatar_url)}" alt="${escapeHtml(user.username)}" class="avatar-sm" />
            <span>@${escapeHtml(user.username)}</span>
          </a>
          <button id="logoutBtn" class="btn btn-outline btn-sm">Logout</button>
        `
            : `
          <a href="/login.html" class="btn btn-outline btn-sm">Login</a>
          <a href="/register.html" class="btn btn-primary btn-sm">Register</a>
        `
        }
      </div>
    </div>
  `;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }
}

document.addEventListener('DOMContentLoaded', renderNavbar);
