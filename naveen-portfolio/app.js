/* Naveen Digital Partner - shared script for index.html and admin.html */
const KEY = 'ndp_projects';
const MAX_SIZE = 2 * 1024 * 1024; // 2 MB per file
const CATEGORIES = ['Canva Designs','Video Editing','SEO Projects','Social Media Marketing','Google Ads','Meta Ads','Email Marketing','Wordpress'];
const SERVICES = [
  ['🔍','SEO','Improve your search ranking with keyword, on-page and technical work.'],
  ['📱','Social Media Marketing','Plan and manage content that builds your audience.'],
  ['🎯','Google Ads','Reach people searching for your product or service.'],
  ['📣','Meta Ads','Targeted campaigns on Facebook and Instagram.'],
  ['✉️','Email Marketing','Newsletters and offers that bring customers back.'],
  ['✍️','Content Creation','Posts, captions and articles written for your customers.'],
  ['🎨','Canva Design','Posters, banners and social media creatives.'],
  ['🎬','Video Editing','Short reels and promo videos with captions.']
];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Storage ---------- */
function getProjects() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved !== null) return JSON.parse(saved);
  } catch (e) { console.warn('Could not read saved projects', e); }
  // Sample entries shown until you save your own changes
  return [
    ['s1','Sample: Festival Offer Poster','Canva Designs','A demo poster concept for a local shop.'],
    ['s2','Sample: Local SEO Plan','SEO Projects','A demo keyword and Google Business Profile plan.'],
    ['s3','Sample: Instagram Calendar','Social Media Marketing','A demo monthly content calendar.']
  ].map(([id,title,category,description]) => ({id,title,category,description,url:'',file:null}));
}
function saveProjects(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
  catch (e) { return false; } // storage full or blocked
}

/* ---------- Previews ---------- */
// PDFs display more reliably from a Blob URL than a data URL
const blobCache = {};
function blobURL(data) {
  if (!blobCache[data]) {
    const bytes = Uint8Array.from(atob(data.split(',')[1]), c => c.charCodeAt(0));
    blobCache[data] = URL.createObjectURL(new Blob([bytes], {type:'application/pdf'}));
  }
  return blobCache[data];
}
function media(p, full) {
  const f = p.file;
  if (!f) return esc(p.category);
  if (f.type.startsWith('image/')) return `<img src="${esc(f.data)}" alt="${esc(p.title)}">`;
  if (f.type.startsWith('video/')) return `<video src="${esc(f.data)}" controls preload="metadata"></video>`;
  const src = blobURL(f.data);
  return `<iframe src="${src}" title="${esc(p.title)}"></iframe>` +
    (full ? `<p><a href="${src}" download="${esc(f.name)}">Download PDF</a></p>` : '');
}
const safeURL = u => /^https?:\/\//i.test(u);
function card(p, admin) {
  return `<article class="card"><div class="preview">${media(p)}</div>
    <span class="tag">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>
    <button class="btn small" data-act="view" data-id="${esc(p.id)}">View Project</button>
    ${admin ? `<button class="btn small outline" data-act="edit" data-id="${esc(p.id)}">Edit</button>
    <button class="btn small danger" data-act="delete" data-id="${esc(p.id)}">Delete</button>` : ''}</article>`;
}
function viewProject(id) {
  const p = getProjects().find(x => x.id === id);
  if (!p) return;
  $('viewerBody').innerHTML = `<h3>${esc(p.title)}</h3><span class="tag">${esc(p.category)}</span>
    ${p.file ? media(p, true) : ''}<p>${esc(p.description)}</p>
    ${safeURL(p.url) ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">Open project link</a>` : ''}`;
  $('viewer').showModal();
}
$('closeViewer').onclick = () => $('viewer').close();
$('viewer').addEventListener('close', () => $('viewerBody').innerHTML = ''); // stops video

/* ---------- Public page ---------- */
function initPublic() {
  let active = 'All Projects';
  $('year').textContent = new Date().getFullYear();
  $('serviceGrid').innerHTML = SERVICES.map(([i,t,d]) =>
    `<div class="card"><div class="icon">${i}</div><h3>${t}</h3><p>${d}</p></div>`).join('');

  function render() {
    $('filters').innerHTML = ['All Projects', ...CATEGORIES].map(c =>
      `<button class="btn small ${c === active ? '' : 'outline'}" aria-pressed="${c === active}">${c}</button>`).join('');
    const list = getProjects().filter(p => active === 'All Projects' || p.category === active);
    $('projectGrid').innerHTML = list.map(p => card(p)).join('') || '<p>No projects in this category yet.</p>';
  }
  $('filters').onclick = e => { if (e.target.matches('button')) { active = e.target.textContent; render(); } };
  $('projectGrid').onclick = e => { if (e.target.dataset.act === 'view') viewProject(e.target.dataset.id); };
  window.addEventListener('storage', render); // refresh when admin tab saves
  render();

  // Mobile navigation
  const toggle = open => {
    $('menu').classList.toggle('open', open);
    $('menuBtn').setAttribute('aria-expanded', open);
  };
  $('menuBtn').onclick = () => toggle(!$('menu').classList.contains('open'));
  $('menu').onclick = e => { if (e.target.matches('a')) toggle(false); };

  // Contact form (demo only: nothing is sent)
  $('contactForm').onsubmit = e => {
    e.preventDefault();
    const form = e.target, msg = $('contactMsg');
    const empty = [...form.querySelectorAll('input,textarea')].some(f => !f.value.trim());
    const badEmail = !/^\S+@\S+\.\S+$/.test(form.elements.email.value.trim());
    msg.className = 'msg' + (empty || badEmail ? ' error' : '');
    if (empty) msg.textContent = 'Please fill in all fields.';
    else if (badEmail) msg.textContent = 'Please enter a valid email address.';
    else { msg.textContent = 'Demo success: the form works, but no message was sent. Please use WhatsApp or Email.'; form.reset(); }
  };
}

/* ---------- Admin page ---------- */
function initAdmin() {
  let editId = null, fileData = null, reading = false;
  const note = (text, bad) => { $('formMsg').textContent = text; $('formMsg').className = 'msg' + (bad ? ' error' : ''); };
  $('category').innerHTML = '<option value="">Choose a category</option>' + CATEGORIES.map(c => `<option>${c}</option>`).join('');

  function showPreview() {
    $('filePreview').hidden = !fileData;
    $('filePreview').innerHTML = fileData ? media({title:'Preview', file:fileData}, false) : '';
  }
  function render() {
    const list = getProjects();
    $('totalProjects').textContent = list.length;
    $('totalCategories').textContent = CATEGORIES.length;
    $('adminList').innerHTML = list.map(p => card(p, true)).join('') || '<p>No projects yet. Add one above.</p>';
  }
  function resetForm() {
    $('projectForm').reset(); editId = fileData = null; reading = false;
    $('formTitle').textContent = 'Add New Project'; showPreview(); note('');
  }
  // Demo login (credentials are visible in this file; not real security)
  function showDashboard(on) {
    $('loginForm').hidden = on; $('dashboard').hidden = $('logoutBtn').hidden = !on;
    if (on) render();
  }
  $('loginForm').onsubmit = e => {
    e.preventDefault();
    if ($('user').value.trim() === 'naveen' && $('pass').value === '1234') {
      sessionStorage.setItem('ndp_admin', '1'); e.target.reset(); $('loginMsg').textContent = ''; showDashboard(true);
    } else $('loginMsg').textContent = 'Wrong username or password.';
  };
  $('logoutBtn').onclick = () => { sessionStorage.removeItem('ndp_admin'); resetForm(); showDashboard(false); };

  // File validation and preview
  $('file').onchange = e => {
    const f = e.target.files[0];
    if (!f) return;
    const okType = /^(image\/(jpeg|png|gif|webp)|video\/(mp4|webm)|application\/pdf)$/.test(f.type) &&
      /\.(jpe?g|png|gif|webp|mp4|webm|pdf)$/i.test(f.name);
    if (!okType || f.size > MAX_SIZE) {
      e.target.value = '';
      return note(okType ? 'File is larger than 2 MB. Choose a smaller file.' : 'Unsupported format. Use JPG, PNG, GIF, WEBP, MP4, WEBM or PDF.', true);
    }
    const reader = new FileReader();
    reading = true;
    reader.onload = () => { fileData = {name:f.name, type:f.type, data:reader.result}; reading = false; showPreview(); note('File ready.'); };
    reader.onerror = () => { reading = false; note('Could not read the file. Try again.', true); };
    reader.readAsDataURL(f);
  };

  // Add or update
  $('projectForm').onsubmit = e => {
    e.preventDefault();
    const p = {id: editId || 'p' + Date.now(), title:$('title').value.trim(), category:$('category').value,
      description:$('description').value.trim(), url:$('url').value.trim(), file:fileData};
    if (reading) return note('The file is still loading. Try again in a moment.', true);
    if (!p.title || !p.category || !p.description) return note('Enter a title, category and description.', true);
    if (p.url && !safeURL(p.url)) return note('The URL must start with http:// or https://', true);
    const list = getProjects();
    const i = list.findIndex(x => x.id === p.id);
    if (i >= 0) list[i] = p; else list.unshift(p);
    if (!saveProjects(list)) return note('Not saved: browser storage is full or blocked. Delete a project or use a smaller file.', true);
    resetForm(); render(); note('Project saved in this browser.');
  };
  $('cancelBtn').onclick = resetForm;

  // View, edit, delete
  $('adminList').onclick = e => {
    const {act, id} = e.target.dataset;
    if (act === 'view') viewProject(id);
    if (act === 'delete' && confirm('Delete this project?')) {
      if (!saveProjects(getProjects().filter(p => p.id !== id))) return alert('Could not delete: storage is blocked.');
      if (editId === id) resetForm();
      render();
    }
    if (act === 'edit') {
      const p = getProjects().find(x => x.id === id);
      resetForm(); editId = id;
      ['title','category','description','url'].forEach(k => $(k).value = p[k]);
      fileData = p.file; showPreview();
      $('formTitle').textContent = 'Edit Project';
      note('Choose a new file only if you want to replace the current one.');
      $('projectForm').scrollIntoView();
    }
  };
  showDashboard(sessionStorage.getItem('ndp_admin') === '1');
}

if ($('dashboard')) initAdmin(); else initPublic();
