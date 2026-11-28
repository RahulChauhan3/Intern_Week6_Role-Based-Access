const API = "/api";
const state = { page: 1, limit: 6, search: "", category: "All", sort: "newest", totalPages: 1, token: localStorage.getItem("postpilot_token"), user: JSON.parse(localStorage.getItem("postpilot_user") || "null") };
const $ = (id) => document.getElementById(id);
const escapeHTML = (s = "") => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const dateLabel = (date) => new Intl.DateTimeFormat("en", { month:"short", day:"numeric", year:"numeric" }).format(new Date(date));
let searchTimer;

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  if (options.body && !(options.body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(API + path, { ...options, headers });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}
function toast(message) { $("toast").textContent = message; $("toast").classList.add("show"); setTimeout(() => $("toast").classList.remove("show"), 2600); }
function updateAccount() {
  $("account").innerHTML = state.user
    ? `${state.user.role === "admin" ? '<button class="btn btn-ghost" id="admin-btn">Admin</button>' : ""}<span style="font-size:11px;color:#738096">${escapeHTML(state.user.name)}${state.user.role === "admin" ? " · ADMIN" : ""}</span><button class="btn btn-ghost" id="write-btn">＋ Write</button><button class="btn btn-primary" id="logout-btn">Log out</button>`
    : `<button class="btn btn-ghost" id="login-btn">Log in</button><button class="btn btn-primary" id="register-btn">Get started</button>`;
  $("login-btn")?.addEventListener("click", () => showAuth("login"));
  $("register-btn")?.addEventListener("click", () => showAuth("register"));
  $("logout-btn")?.addEventListener("click", () => { state.token = null; state.user = null; localStorage.removeItem("postpilot_token"); localStorage.removeItem("postpilot_user"); updateAccount(); toast("You have been logged out."); });
  $("write-btn")?.addEventListener("click", showCreatePost);
  $("admin-btn")?.addEventListener("click", () => { history.pushState({}, "", "/admin"); renderAdminRoute(); });
}
function showAuth(mode) {
  const isRegister = mode === "register";
  $("auth-content").innerHTML = `<form class="dialog-form" id="auth-form"><h2>${isRegister ? "Create your account." : "Welcome back."}</h2><p>${isRegister ? "Join the conversation. Your account starts with reader permissions." : "Sign in to continue to your publishing space."}</p>${isRegister ? '<label>Your name<input name="name" required maxlength="80" placeholder="Alex Morgan"></label>' : ""}<label>Email address<input name="email" type="email" required placeholder="you@example.com"></label><label>Password<input name="password" type="password" minlength="8" required placeholder="At least 8 characters"></label><button class="btn btn-primary">${isRegister ? "Create account" : "Sign in"}</button><span class="switch" id="auth-switch">${isRegister ? "Already have an account? Log in" : "New here? Create an account"}</span></form>`;
  $("auth-dialog").showModal();
  $("auth-switch").onclick = () => showAuth(isRegister ? "login" : "register");
  $("auth-form").onsubmit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await api(`/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      state.token = result.token; state.user = result.user;
      localStorage.setItem("postpilot_token", state.token); localStorage.setItem("postpilot_user", JSON.stringify(state.user));
      $("auth-dialog").close(); updateAccount(); toast("You're signed in."); loadPosts();
    } catch (error) { toast(error.message); }
  };
}
function showCreatePost() {
  $("post-content").innerHTML = `<form class="dialog-form" id="create-form"><h2>Publish a story.</h2><p>Share something useful with the PostPilot community.</p><label>Title<input name="title" required minlength="4" maxlength="140" placeholder="A lesson worth sharing"></label><label>Short description<input name="excerpt" required maxlength="280" placeholder="What will readers take away?"></label><label>Category<select name="category"><option>Engineering</option><option>Design</option><option>Product</option><option>Career</option><option>Technology</option><option>General</option></select></label><label>Story<textarea name="content" required minlength="20" placeholder="Write your story…"></textarea></label><label>Tags (comma separated)<input name="tags" placeholder="javascript, product, learning"></label><button class="btn btn-primary">Publish story</button></form>`;
  $("post-dialog").showModal();
  $("create-form").onsubmit = async (event) => {
    event.preventDefault(); const raw = Object.fromEntries(new FormData(event.currentTarget));
    raw.tags = raw.tags.split(",").map(t => t.trim()).filter(Boolean);
    try { await api("/posts", { method:"POST", body:JSON.stringify(raw) }); $("post-dialog").close(); state.page=1; loadPosts(); toast("Your story is live."); }
    catch (error) { toast(error.message); }
  };
}
function renderPosts(posts) {
  $("posts").innerHTML = posts.map(post => `<article class="post-card" data-id="${post._id}"><div class="post-image">${post.image?.url ? `<img src="${escapeHTML(post.image.url)}" alt="${escapeHTML(post.title)}" loading="lazy">` : "P."}</div><div class="post-body"><span class="category-tag">${escapeHTML(post.category)}</span><h3>${escapeHTML(post.title)}</h3><p>${escapeHTML(post.excerpt)}</p><div class="post-meta"><span>${escapeHTML(post.author?.name || "PostPilot author")}</span><span>${dateLabel(post.createdAt)}</span></div></div></article>`).join("");
  document.querySelectorAll(".post-card").forEach(card => card.addEventListener("click", () => showPost(card.dataset.id)));
}
async function loadPosts() {
  $("status").textContent = "Finding the right stories…";
  const query = new URLSearchParams({ page:state.page, limit:state.limit, search:state.search, category:state.category, sort:state.sort });
  try {
    const result = await api(`/posts?${query}`);
    renderPosts(result.data);
    state.totalPages = Math.max(1, result.pagination.totalPages);
    $("status").textContent = result.pagination.total ? `${result.pagination.total} ${result.pagination.total === 1 ? "story" : "stories"} found` : "No stories match those filters. Try another search.";
    $("page-info").textContent = `PAGE ${state.page} OF ${state.totalPages}`;
    $("prev").disabled = !result.pagination.hasPreviousPage;
    $("next").disabled = !result.pagination.hasNextPage;
  } catch (error) { $("status").textContent = error.message; $("posts").innerHTML = ""; }
}
async function showPost(id) {
  try {
    const { data: post } = await api(`/posts/${id}`);
    const canManage = state.user && (state.user.role === "admin" || state.user.id === post.author?._id);
    $("post-content").innerHTML = `<span class="category-tag">${escapeHTML(post.category)}</span><h2 class="detail-title">${escapeHTML(post.title)}</h2><p style="color:#8791a2;font-size:11px">By ${escapeHTML(post.author?.name || "Author")} · ${dateLabel(post.createdAt)}</p>${post.image?.url ? `<img class="detail-image" src="${escapeHTML(post.image.url)}" alt="${escapeHTML(post.title)}">` : ""}<p class="detail-copy">${escapeHTML(post.content)}</p>${canManage ? `<form id="image-form" class="dialog-form"><label>Post cover image (JPEG, PNG, WEBP or GIF · max 5 MB)<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif" required></label><button class="btn btn-primary">Upload / replace image</button></form>` : ""}`;
    if (canManage) $("image-form").onsubmit = async (event) => {
      event.preventDefault(); const file = event.currentTarget.image.files[0];
      if (!file || !["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)) return toast("Choose a JPEG, PNG, WEBP or GIF image.");
      if (file.size > 5 * 1024 * 1024) return toast("Image must be 5 MB or smaller.");
      const form = new FormData(); form.append("image", file);
      try { await api(`/posts/${id}/image`, { method:"POST", body:form }); $("post-dialog").close(); loadPosts(); toast("Image uploaded."); }
      catch (error) { toast(error.message); }
    };
    $("post-dialog").showModal();
  } catch (error) { toast(error.message); }
}
$("search").addEventListener("input", event => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.search=event.target.value.trim(); state.page=1; loadPosts(); }, 350); });
$("category").addEventListener("change", event => { state.category=event.target.value; state.page=1; loadPosts(); });
$("sort").addEventListener("change", event => { state.sort=event.target.value; state.page=1; loadPosts(); });
$("prev").addEventListener("click", () => { if (state.page>1) { state.page--; loadPosts(); } });
$("next").addEventListener("click", () => { if (state.page<state.totalPages) { state.page++; loadPosts(); } });
async function renderAdminRoute() {
  if (location.pathname !== "/admin") return;
  if (!state.token || !state.user || state.user.role !== "admin") {
    history.replaceState({}, "", "/");
    toast("Admin access is restricted to administrators.");
    return;
  }
  try {
    const stats = await api("/posts/admin/overview");
    $("status").textContent = "ADMINISTRATION";
    $("posts").innerHTML = `<div class="admin-note" style="grid-column:1/-1;padding:28px"><h2>Platform overview</h2><p>Authenticated administrator session verified by the API.</p><div style="display:flex;gap:48px"><div><strong style="font-size:32px">${stats.posts}</strong><br>Posts</div><div><strong style="font-size:32px">${stats.users}</strong><br>Users</div></div></div>`;
    $("page-info").textContent = "ADMIN DASHBOARD";
    $("prev").disabled = true; $("next").disabled = true;
  } catch (error) { history.replaceState({}, "", "/"); toast(error.message); }
}
window.addEventListener("popstate", () => location.pathname === "/admin" ? renderAdminRoute() : loadPosts());
updateAccount();
if (location.pathname === "/admin") renderAdminRoute(); else loadPosts();
