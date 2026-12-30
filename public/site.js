const root = document.documentElement;
const theme = document.querySelector('.theme');
const toggle = document.querySelector('.switch');

function applyTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-pressed', String(dark));
  toggle.textContent = dark ? '切换到白天' : '切换到夜间';
}
function changeTheme() {
  const dark = !root.classList.contains('dark');
  applyTheme(dark);
  try {
    localStorage.setItem('workshop-theme', dark ? 'night' : 'day');
  } catch {}
}
try {
  applyTheme(localStorage.getItem('workshop-theme') === 'night');
} catch {}
theme.addEventListener('click', changeTheme);
toggle.addEventListener('click', changeTheme);

const modal = document.querySelector('dialog');
const projects = new Map([
  ['hatch', ['01 / GAME', '孵了个啥']],
  ['anchor', ['02 / TOOL', 'Re:Anchor']],
  ['studio', ['03 / WEB', '造物实验室']],
]);
const block = document.querySelector('.block');
const rec = document.getElementById('rec');

function setBlocked(on) {
  rec.classList.toggle('blocked', on);
  rec.textContent = on ? '已屏蔽' : '为你推荐';
  block.textContent = on ? '恢复推荐' : '屏蔽推荐';
}
block.addEventListener('click', () => setBlocked(!rec.classList.contains('blocked')));

function updateProject() {
  const key = location.hash.slice(1);
  if (!projects.has(key)) {
    modal.close();
    return;
  }
  const [label, title] = projects.get(key);
  modal.querySelector('small').textContent = label;
  document.getElementById('project-title').textContent = title;
  for (const panel of modal.querySelectorAll('article')) {
    panel.hidden = panel.id !== key + '-panel';
  }
  setBlocked(false);
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function dismiss() {
  if (history.state?.workshopPanel) history.back();
  else {
    history.replaceState(null, '', location.pathname + location.search);
    modal.close();
  }
}
for (const link of document.querySelectorAll('.card,.pin')) {
  link.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    history.pushState({ workshopPanel: true }, '', link.hash);
    updateProject();
  });
}
modal.querySelector('.close').addEventListener('click', dismiss);
modal.addEventListener('cancel', (e) => {
  e.preventDefault();
  dismiss();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) dismiss();
});
window.addEventListener('hashchange', updateProject);
updateProject();
