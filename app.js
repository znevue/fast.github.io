// 数据模型：{ categories: [ {id, name, links:[{id,title,url,note}]} ], meta:{version:1} }
const STORAGE_KEY = 'quicklinksData.v1';

const els = {
  categories: null,
  addCategoryBtn: null,
  importFile: null,
  exportBtn: null,
  resetBtn: null,
  modal: null,
  modalTitle: null,
  linkForm: null,
  fieldCategoryId: null,
  fieldLinkId: null,
  fieldTitle: null,
  fieldUrl: null,
  fieldNote: null,
  cancelModalBtn: null,
  closeModalBtn: null,
  toast: null,
};

let state = {
  categories: [],
  meta: { version: 1 }
};

// 简易 UUID
const uid = () => 'id-' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  bindEls();
  await initData();
  renderAll();
  bindGlobal();
});

function bindEls(){
  els.categories = document.getElementById('categories');
  els.addCategoryBtn = document.getElementById('addCategoryBtn');
  els.importFile = document.getElementById('importFile');
  els.exportBtn = document.getElementById('exportBtn');
  els.resetBtn = document.getElementById('resetBtn');

  els.modal = document.getElementById('linkModal');
  els.modalTitle = document.getElementById('modalTitle');
  els.linkForm = document.getElementById('linkForm');
  els.fieldCategoryId = document.getElementById('fieldCategoryId');
  els.fieldLinkId = document.getElementById('fieldLinkId');
  els.fieldTitle = document.getElementById('fieldTitle');
  els.fieldUrl = document.getElementById('fieldUrl');
  els.fieldNote = document.getElementById('fieldNote');
  els.cancelModalBtn = document.getElementById('cancelModalBtn');
  els.closeModalBtn = document.getElementById('closeModalBtn');
  els.toast = document.getElementById('toast');
}

async function initData(){
  // 优先从 localStorage
  const local = localStorage.getItem(STORAGE_KEY);
  if (local) {
    try {
      state = normalize(JSON.parse(local));
      return;
    } catch(e){
      console.warn('Local data parse error, fallback to data.json', e);
    }
  }
  // 尝试从 data.json 读取
  try {
    const res = await fetch('./data.json', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      state = normalize(json);
      save();
      return;
    }
  } catch(e){
    console.warn('Fetch data.json failed:', e);
  }
  // 默认示例
  state = normalize(defaultData());
  save();
}

function normalize(data){
  const out = { categories: Array.isArray(data.categories) ? data.categories : [], meta: data.meta || {version:1} };
  out.categories = out.categories.map(cat => ({
    id: cat.id || uid(),
    name: cat.name || '未命名分类',
    links: Array.isArray(cat.links) ? cat.links.map(l => ({
      id: l.id || uid(),
      title: l.title || '未命名链接',
      url: l.url || '',
      note: l.note || ''
    })) : []
  }));
  return out;
}

function save(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toast(msg){
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 1600);
}

/* 渲染 */
function renderAll(){
  els.categories.innerHTML = '';
  state.categories.forEach(cat => {
    els.categories.appendChild(renderCategory(cat));
  });
  mountCategorySortable();
}

function renderCategory(cat){
  const sec = document.createElement('section');
  sec.className = 'category';
  sec.dataset.id = cat.id;

  // header
  const header = document.createElement('div');
  header.className = 'cat-header';

  const handleBtn = document.createElement('button');
  handleBtn.className = 'drag-handle';
  handleBtn.title = '拖动分类排序（仅此处可拖动）';
  handleBtn.innerHTML = svgBurger();

  const titleEl = document.createElement('h2');
  titleEl.className = 'cat-title';
  titleEl.textContent = cat.name;

  const actions = document.createElement('div');
  actions.className = 'cat-actions';

  const addLinkBtn = document.createElement('button');
  addLinkBtn.className = 'icon-btn success';
  addLinkBtn.title = '添加链接';
  addLinkBtn.innerHTML = svgPlus();
  addLinkBtn.addEventListener('click', () => openLinkModal(cat.id));

  const editCatBtn = document.createElement('button');
  editCatBtn.className = 'icon-btn';
  editCatBtn.title = '重命名分类';
  editCatBtn.innerHTML = svgEdit();
  editCatBtn.addEventListener('click', () => renameCategory(cat.id));

  const delCatBtn = document.createElement('button');
  delCatBtn.className = 'icon-btn danger';
  delCatBtn.title = '删除分类';
  delCatBtn.innerHTML = svgTrash();
  delCatBtn.addEventListener('click', () => deleteCategory(cat.id));

  actions.append(addLinkBtn, editCatBtn, delCatBtn);
  header.append(handleBtn, titleEl, actions);
  sec.appendChild(header);

  // links grid
  const grid = document.createElement('div');
  grid.className = 'links-grid';
  grid.dataset.catId = cat.id;

  cat.links.forEach(link => {
    grid.appendChild(renderLinkCard(cat.id, link));
  });

  sec.appendChild(grid);

  // 对该 grid 启用 Sortable
  setTimeout(() => mountLinksSortable(grid, cat.id), 0);

  return sec;
}

function renderLinkCard(catId, link){
  const card = document.createElement('article');
  card.className = 'link-card';
  card.dataset.id = link.id;

  // 顶部动作区
  const top = document.createElement('div');
  top.className = 'card-top';

  const openBtn = document.createElement('a');
  openBtn.className = 'badge-open no-drag';
  openBtn.href = link.url || '#';
  openBtn.target = '_blank';
  openBtn.rel = 'noopener';
  openBtn.title = '打开链接';
  openBtn.innerHTML = '打开';

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'icon-btn no-drag';
  editBtn.title = '编辑链接';
  editBtn.innerHTML = svgEdit();
  editBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    openLinkModal(catId, link.id);
  });

  const delBtn = document.createElement('button');
  delBtn.className = 'icon-btn danger no-drag';
  delBtn.title = '删除链接';
  delBtn.innerHTML = svgTrash();
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteLink(catId, link.id);
  });

  actions.append(editBtn, delBtn);
  top.append(openBtn, actions);

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = link.title || '未命名链接';

  const url = document.createElement('div');
  url.className = 'card-url';
  const urlA = document.createElement('a');
  urlA.href = link.url || '#';
  urlA.target = '_blank';
  urlA.rel = 'noopener';
  urlA.textContent = link.url || '';
  url.appendChild(urlA);

  const note = document.createElement('div');
  note.className = 'card-note';
  note.textContent = link.note || '';

  // 双击编辑
  card.addEventListener('dblclick', (e) => {
    openLinkModal(catId, link.id);
  });

  card.append(top, title, url, note);
  return card;
}

/* 绑定顶部按钮 */
function bindGlobal(){
  els.addCategoryBtn.addEventListener('click', addCategory);
  els.exportBtn.addEventListener('click', exportJSON);
  els.importFile.addEventListener('change', importJSON);
  els.resetBtn.addEventListener('click', () => {
    if (confirm('确认清空本地更改并重新载入 data.json/默认数据？')) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });

  // 弹窗交互
  els.cancelModalBtn.addEventListener('click', closeLinkModal);
  els.closeModalBtn.addEventListener('click', closeLinkModal);
  els.linkForm.addEventListener('submit', submitLinkForm);

  // ESC 关闭
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLinkModal();
  });
  // 点击遮罩关闭
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeLinkModal();
  });
}

/* 分类操作 */
function addCategory(){
  const name = prompt('请输入分类名称：');
  if (!name) return;
  state.categories.push({ id: uid(), name: name.trim(), links: [] });
  save(); renderAll(); toast('已添加分类');
}

function renameCategory(catId){
  const cat = state.categories.find(c => c.id === catId);
  if (!cat) return;
  const name = prompt('重命名分类：', cat.name);
  if (!name) return;
  cat.name = name.trim();
  save(); renderAll(); toast('已重命名分类');
}

function deleteCategory(catId){
  const cat = state.categories.find(c => c.id === catId);
  if (!cat) return;
  if (!confirm(`确认删除分类「${cat.name}」及其所有链接？`)) return;
  state.categories = state.categories.filter(c => c.id !== catId);
  save(); renderAll(); toast('已删除分类');
}

/* 链接弹窗 */
function openLinkModal(catId, linkId = ''){
  els.fieldCategoryId.value = catId;
  els.fieldLinkId.value = linkId;
  if (linkId){
    const link = findLink(catId, linkId);
    els.modalTitle.textContent = '编辑链接';
    els.fieldTitle.value = link.title || '';
    els.fieldUrl.value = link.url || '';
    els.fieldNote.value = link.note || '';
  } else {
    els.modalTitle.textContent = '添加链接';
    els.fieldTitle.value = '';
    els.fieldUrl.value = '';
    els.fieldNote.value = '';
  }
  els.modal.classList.remove('hidden');
  els.modal.setAttribute('aria-hidden','false');
  setTimeout(() => els.fieldTitle.focus(), 30);
}

function closeLinkModal(){
  els.modal.classList.add('hidden');
  els.modal.setAttribute('aria-hidden','true');
}

function submitLinkForm(e){
  e.preventDefault();
  const catId = els.fieldCategoryId.value;
  const linkId = els.fieldLinkId.value;
  let title = els.fieldTitle.value.trim();
  let url = els.fieldUrl.value.trim();
  const note = els.fieldNote.value.trim();

  if (!title || !url) { toast('标题和 URL 必填'); return; }
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  const cat = state.categories.find(c => c.id === catId);
  if (!cat) return;

  if (linkId) {
    const link = cat.links.find(l => l.id === linkId);
    if (!link) return;
    link.title = title; link.url = url; link.note = note;
    toast('已更新链接');
  } else {
    cat.links.push({ id: uid(), title, url, note });
    toast('已添加链接');
  }

  save(); renderAll(); closeLinkModal();
}

/* 链接操作（卡片按钮用） */
function deleteLink(catId, linkId){
  const cat = state.categories.find(c => c.id === catId);
  if (!cat) return;
  const link = cat.links.find(l => l.id === linkId);
  if (!link) return;
  if (!confirm(`确认删除链接「${link.title}」？`)) return;
  cat.links = cat.links.filter(l => l.id !== linkId);
  save(); renderAll(); toast('已删除链接');
}

function findLink(catId, linkId){
  const cat = state.categories.find(c => c.id === catId);
  if (!cat) return null;
  return cat.links.find(l => l.id === linkId) || null;
}

/* 拖拽排序 */
function mountCategorySortable(){
  // 移除旧实例（如果重复渲染）
  if (els.categories._sortable) {
    els.categories._sortable.destroy();
    els.categories._sortable = null;
  }
  const sortable = new Sortable(els.categories, {
    animation: 150,
    handle: '.drag-handle', // 仅通过左上角图标拖动
    ghostClass: 'drag-ghost',
    onEnd: () => {
      // 读取 DOM 顺序更新 state
      const newOrder = Array.from(els.categories.querySelectorAll('.category')).map(sec => sec.dataset.id);
      state.categories.sort((a, b) => newOrder.indexOf(a.id) - newOrder.indexOf(b.id));
      save();
      toast('已调整分类顺序');
    }
  });
  els.categories._sortable = sortable;
}

function mountLinksSortable(gridEl, catId){
  // 避免重复创建
  if (gridEl._sortable) { gridEl._sortable.destroy(); gridEl._sortable = null; }
  const sortable = new Sortable(gridEl, {
    animation: 150,
    ghostClass: 'drag-ghost',
    filter: '.no-drag, a, button', // 不从按钮/链接处开始拖拽
    preventOnFilter: false,
    group: { name: `links-${catId}`, pull: false, put: false }, // 仅同分类内排序
    onEnd: () => {
      const cat = state.categories.find(c => c.id === catId);
      if (!cat) return;
      const order = Array.from(gridEl.querySelectorAll('.link-card')).map(c => c.dataset.id);
      cat.links.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
      save();
      toast('已调整标签顺序');
    }
  });
  gridEl._sortable = sortable;
}

/* 导入/导出 */
function exportJSON(){
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'data.json';
  document.body.appendChild(a); a.click();
  a.remove(); URL.revokeObjectURL(url);
  toast('已导出 JSON');
}

function importJSON(ev){
  const file = ev.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const json = JSON.parse(reader.result);
      state = normalize(json);
      save(); renderAll();
      toast('已导入 JSON');
    } catch(e){
      alert('JSON 解析失败：' + e.message);
    } finally {
      ev.target.value = '';
    }
  };
  reader.readAsText(file, 'utf-8');
}

/* 默认数据（首次无 data.json 时） */
function defaultData(){
  return {
    meta: { version: 1 },
    categories: [
      {
        id: uid(),
        name: '交换机安装与维护',
        links: [
          { id: uid(), title: 'Cisco 安装指南', url: 'https://www.cisco.com/', note: '通用安装说明与最佳实践' },
          { id: uid(), title: 'H3C 技术支持', url: 'https://www.h3c.com/cn/Service/', note: '手册下载、案例库' },
        ]
      },
      {
        id: uid(),
        name: '服务器 BIOS / 固件',
        links: [
          { id: uid(), title: 'Dell BIOS 指南', url: 'https://www.dell.com/support/home/zh-cn', note: '型号选择后查看 BIOS 文档' },
          { id: uid(), title: 'HPE 文档', url: 'https://support.hpe.com/hpesc/public/home', note: '固件与维护手册' },
        ]
      }
    ]
  };
}

/* SVG 图标（现代简约风） */
function svgBurger(){
  return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
}
function svgPlus(){
  return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
}
function svgEdit(){
  return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M4 15.5V20h4.5L19 9.5l-4.5-4.5L4 15.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 5.5l4.5 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
}
function svgTrash(){
  return '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 7h12M9 7V5h6v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}