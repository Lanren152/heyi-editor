import {
  COMPARE_ROW_KINDS,
  createBlankProject,
  createDefaultCard,
  createDefaultProject,
  getCard,
  normalizeProject,
  RIBBON_MASTERS,
  serializeProject,
  updatePath,
} from './state.js';
import { getTemplate, getTemplateLabel } from './templates.js';
import { PROJECT_REGISTRY, loadProjectPreset } from './project-registry.js';
import { getLayersForCard, toggleLayer } from './layers.js';
import { DECOR_SCALE_MIN, getDecorLayout, getDecorMaxScale, getDecorSlot, getDecorSlots } from './decor.js';
import { getAdjacentCardIndex } from './navigation.js';
import { getDiagnostics, renderProject, renderSeriesBackground, sliceCard } from './svg.js';
import { exportJson, exportManifest, exportPng, exportSvg, exportThumbnail, prepareSvg } from './export.js';

const STORAGE_KEY = 'heyi-groupbuy-editor-v1';
const ACTIVE_PROJECT_KEY = 'heyi-groupbuy-editor-active-project';
const PROJECT_STORAGE_PREFIX = 'heyi-groupbuy-editor-project:';
const CUSTOM_PROJECTS_KEY = 'heyi-groupbuy-editor-custom-projects';
let project = loadProject();
let activeTab = 'content';
const RESPONSIVE_STACK_BREAKPOINT = 1040;
const isNarrowViewport = () => window.matchMedia?.(`(max-width: ${RESPONSIVE_STACK_BREAKPOINT}px)`).matches === true;
let previewMode = isNarrowViewport() ? 'single' : 'panorama';
let showSeamGuides = false;
let showSafeArea = false;
let propManifest = {};
const DEBUG_SLOTS = new URLSearchParams(window.location.search).get('debug') === 'slots';
let undoStack = [];
let lastSnapshot = null;
let toastTimer = null;
let previewRenderId = 0;

const $ = (selector) => document.querySelector(selector);

function loadProject() {
  try {
    const activeId = localStorage.getItem(ACTIVE_PROJECT_KEY) || 'gu-fa-song-jin';
    const saved = localStorage.getItem(projectStorageKey(activeId));
    if (saved) return normalizeProject(JSON.parse(saved));
    if (activeId.startsWith('custom-')) return createBlankProject(activeId, getCustomProjectTitle(activeId));
    const legacy = localStorage.getItem(STORAGE_KEY);
    if (legacy && activeId === 'gu-fa-song-jin') {
      const migrated = normalizeProject(JSON.parse(legacy));
      migrated.projectId = activeId;
      migrated.projectTitle = '古法松筋推拿';
      localStorage.setItem(projectStorageKey(activeId), serializeProject(migrated));
      return migrated;
    }
    return createDefaultProject();
  } catch (error) {
    console.warn('项目读取失败，已使用古法松筋推拿样板。', error);
    return createDefaultProject();
  }
}

function projectStorageKey(projectId) {
  return `${PROJECT_STORAGE_PREFIX}${projectId}`;
}

function getCustomProjects() {
  try { return JSON.parse(localStorage.getItem(CUSTOM_PROJECTS_KEY) || '[]'); }
  catch { return []; }
}

function saveCustomProjects(items) {
  localStorage.setItem(CUSTOM_PROJECTS_KEY, JSON.stringify(items));
}

function getCustomProjectTitle(projectId) {
  return getCustomProjects().find((item) => item.id === projectId)?.title || '新项目';
}

function saveProject() {
  project = normalizeProject(project);
  const snapshot = serializeProject(project);
  if (lastSnapshot !== null && snapshot !== lastSnapshot) {
    undoStack.push(lastSnapshot);
    if (undoStack.length > 40) undoStack.shift();
  }
  lastSnapshot = snapshot;
  updateUndoButton();
  const projectId = project.projectId || 'gu-fa-song-jin';
  project.projectId = projectId;
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  localStorage.setItem(projectStorageKey(projectId), serializeProject(project));
  if (projectId === 'gu-fa-song-jin') localStorage.setItem(STORAGE_KEY, serializeProject(project));
  $('#saveStatus').textContent = `已保存 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
}

async function loadPropManifest() {
  try {
    const response = await fetch('assets/props/manifest.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`manifest ${response.status}`);
    const data = await response.json();
    propManifest = data && typeof data === 'object' ? data : {};
  } catch {
    propManifest = {};
  }
}

async function initializeProject() {
  const activeId = localStorage.getItem(ACTIVE_PROJECT_KEY);
  if (activeId && !localStorage.getItem(projectStorageKey(activeId)) && !activeId.startsWith('custom-')) {
    try {
      project = normalizeProject(await loadProjectPreset(activeId));
      project.projectId = activeId;
      saveProject();
    } catch (error) {
      console.warn('项目预设读取失败，已使用古法松筋推拿样板。', error);
    }
  }
  await loadPropManifest();
  lastSnapshot = serializeProject(project);
  updateUndoButton();
  renderAll();
}
function renderProjectSelector() {
  const selector = $('#projectSelector');
  if (!selector) return;
  const currentId = project.projectId || 'gu-fa-song-jin';
  const custom = getCustomProjects();
  selector.innerHTML = [...PROJECT_REGISTRY, ...custom.map((item) => ({ id: item.id, title: `${item.title}（自定义）` }))]
    .map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === currentId ? 'selected' : ''}>${escapeHtml(item.title)}</option>`).join('');
}

async function switchProject(projectId) {
  try {
    saveProject();
    const saved = localStorage.getItem(projectStorageKey(projectId));
    if (saved) project = normalizeProject(JSON.parse(saved));
    else if (projectId.startsWith('custom-')) project = createBlankProject(projectId, getCustomProjectTitle(projectId));
    else project = normalizeProject(await loadProjectPreset(projectId));
    project.projectId = projectId;
    undoStack = [];
    lastSnapshot = null;
    localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
    saveProject();
    activeTab = 'content';
    renderProjectSelector();
    renderAll();
    notify(`已切换到：${project.projectTitle || project.brand?.name || '项目'}`);
  } catch (error) {
    notify(`项目切换失败：${error.message}`);
  }
}

function createNewProject() {
  const projectId = `custom-${Date.now()}`;
  const title = '新项目';
  saveCustomProjects([...getCustomProjects(), { id: projectId, title }]);
  project = createBlankProject(projectId, title);
  undoStack = [];
  lastSnapshot = null;
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  saveProject();
  renderProjectSelector();
  renderAll();
  notify('已创建空白项目，请填写项目内容。');
}

// 恢复的必须是“当前项目”：内置项目回到自己的 preset，自定义项目回到空白结构。
// 旧实现对所有内置项目一律灌古法样板，projectId 又会被 saveProject 兜底成 gu-fa-song-jin，
// 结果在专项部位特调上点恢复会切到古法并覆盖古法的本地存档。
async function resetCurrentProject() {
  const projectId = project.projectId || 'gu-fa-song-jin';
  if (projectId.startsWith('custom-')) {
    project = createBlankProject(projectId, project.projectTitle || '新项目');
  } else {
    let preset;
    try {
      preset = await loadProjectPreset(projectId);
    } catch (error) {
      notify(`恢复失败：${error.message}`);
      return;
    }
    project = normalizeProject(preset);
    project.projectId = projectId;
    project.projectTitle = PROJECT_REGISTRY.find((item) => item.id === projectId)?.title || project.projectTitle;
  }
  undoStack = [];
  lastSnapshot = null;
  commit(true);
  notify(
    projectId.startsWith('custom-')
      ? '已重置为空白项目。'
      : `已恢复${PROJECT_REGISTRY.find((item) => item.id === projectId)?.title || '当前项目'}样板。`,
  );
}


function escapeHtml(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

// 全站 18 处调用 notify，但函数本身缺失，任何提示路径都会抛 ReferenceError
// （切换项目、恢复项目、导出、导入全部中招）。这里补回实现，class 名对齐 styles.css 的 .toast.is-visible。
function notify(message) {
  const toast = $('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

function updateUndoButton() {
  const button = $('#undoProject');
  if (button) button.disabled = undoStack.length === 0;
}

function undoProject() {
  if (!undoStack.length) return notify('没有可撤销的修改。');
  const snapshot = undoStack.pop();
  project = normalizeProject(JSON.parse(snapshot));
  lastSnapshot = serializeProject(project);
  localStorage.setItem(ACTIVE_PROJECT_KEY, project.projectId);
  localStorage.setItem(projectStorageKey(project.projectId), lastSnapshot);
  renderProjectSelector();
  renderAll();
  updateUndoButton();
  notify('已撤销上一步。');
}

function copyCurrentProject() {
  const clone = normalizeProject(JSON.parse(serializeProject(project)));
  const projectId = `custom-${Date.now()}`;
  const title = `${clone.projectTitle || clone.cards?.[0]?.data?.projectName || '项目'} 副本`;
  clone.projectId = projectId;
  clone.projectTitle = title;
  clone.cards.forEach((card, index) => { card.id = `${card.type}-${Date.now()}-${index}`; });
  clone.activeCardId = clone.cards[0].id;
  saveCustomProjects([...getCustomProjects(), { id: projectId, title }]);
  project = clone;
  undoStack = [];
  lastSnapshot = null;
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  commit(true);
  notify('已复制为新的自定义项目。');
}

function swapCompareCard(card) {
  const data = card.data;
  [data.currentName, data.otherName] = [data.otherName, data.currentName];
  [data.currentIcon, data.otherIcon] = [data.otherIcon, data.currentIcon];
  (data.rows || []).forEach((row) => { [row.current, row.other] = [row.other, row.current]; });
}

function activeCard() { return getCard(project); }

function syncPreviewModeButtons() {
  document.querySelectorAll('[data-preview-mode]').forEach((item) => {
    item.classList.toggle('is-active', item.dataset.previewMode === previewMode);
  });
}

function syncSinglePreviewNavigation() {
  const currentIndex = project.cards.findIndex((card) => card.id === project.activeCardId);
  const safeIndex = Math.max(0, currentIndex);
  const singleMode = previewMode === 'single';
  const previous = $('[data-preview-nav="prev"]');
  const next = $('[data-preview-nav="next"]');
  const position = $('#singlePreviewPosition');
  if (!previous || !next || !position) return;
  previous.disabled = !singleMode || safeIndex <= 0;
  next.disabled = !singleMode || safeIndex >= project.cards.length - 1;
  previous.setAttribute('aria-hidden', String(!singleMode));
  next.setAttribute('aria-hidden', String(!singleMode));
  position.textContent = singleMode ? `第 ${safeIndex + 1} / ${project.cards.length} 张` : '切换到单卡后导航';
  position.classList.toggle('is-muted', !singleMode);
}

function navigateSinglePreview(direction) {
  if (previewMode !== 'single') return;
  const index = getAdjacentCardIndex(project.cards, project.activeCardId, direction);
  const card = project.cards[index];
  if (!card || card.id === project.activeCardId) return;
  project.activeCardId = card.id;
  commit(true);
}

function commit(renderControls = false) {
  saveProject();
  renderProjectSelector();
  renderPreview();
  renderCards();
  renderDiagnostics();
  if (renderControls) renderTabPanel();
}

function renderTabPanel() {
  const panel = $('#tabPanel');
  if (activeTab === 'content') panel.innerHTML = renderContentPanel(activeCard());
  if (activeTab === 'theme') panel.innerHTML = renderThemePanel();
  if (activeTab === 'material') panel.innerHTML = renderMaterialPanel();
  if (activeTab === 'layers') panel.innerHTML = renderLayersPanel(activeCard());
}

function renderContentPanel(card) {
  const template = getTemplate(card.type);
  const fields = template.fields.map((field) => renderField(card, field)).join('');
  const durationSection = card.type === 'cover' ? renderDurationEditor(card) : '';
  const featureSection = card.type === 'audience' ? renderFeatureEditor(card) : '';
  const closeSection = card.type === 'close' ? renderClosePromiseEditor(card) : '';
  const compareSwap = card.type === 'compare' ? `${renderCompareRowsEditor(card)}<div class="field-group"><button class="button button-ghost full" data-swap-compare type="button">左右项目互换</button><div class="field-help">交换左右项目名称、图标和三行内容，不改变版式。</div></div>` : '';
  const decorSection = renderDecorEditor(card);
  const brandField = `<div class="field-group"><label for="project-brand-name">品牌店名</label><input class="text-input" id="project-brand-name" data-project-path="brand.name" value="${escapeHtml(project.brand.name || '')}"/></div>`;
  return `${brandField}<div class="panel-intro"><span class="eyebrow">${escapeHtml(template.label)}</span><p>${escapeHtml(template.description)}</p></div>${fields}${durationSection}${featureSection}${closeSection}${compareSwap}${decorSection}<div class="field-help">中文文字保持可编辑 SVG。品牌 Logo、字体角色、绘制材质母版与安全边距由系统约束。</div>`;
}

function getPathValue(card, relativePath) {
  return relativePath.split('.').reduce((value, key) => value?.[key], card);
}

function renderField(card, field) {
  const value = getPathValue(card, field.path);
  if (field.type === 'features') return '';
  const id = `field-${field.path.replaceAll('.', '-')}`;
  if (field.type === 'textarea') return `<div class="field-group"><label for="${id}">${escapeHtml(field.label)}</label><textarea class="textarea" id="${id}" data-card-path="${escapeHtml(field.path)}">${escapeHtml(value || '')}</textarea></div>`;
  if (field.type === 'list') return `<div class="field-group"><label>${escapeHtml(field.label)}</label><div class="stack">${(value || []).map((item, index) => `<div class="list-row"><input class="text-input" data-list-path="${escapeHtml(field.path)}" data-index="${index}" value="${escapeHtml(item)}" aria-label="${escapeHtml(field.label)} ${index + 1}"/><button class="mini-button" data-remove-list="${escapeHtml(field.path)}" data-index="${index}" aria-label="删除 ${escapeHtml(field.label)} ${index + 1}" type="button">×</button></div>`).join('')}<button class="button button-ghost full" data-add-list="${escapeHtml(field.path)}" type="button">+ 添加一项</button></div></div>`;
  return `<div class="field-group"><label for="${id}">${escapeHtml(field.label)}</label><input class="text-input" id="${id}" data-card-path="${escapeHtml(field.path)}" value="${escapeHtml(value || '')}"/></div>`;
}

function renderDurationEditor(card) {
  const options = card.data.durationOptions || [];
  const multiple = options.length > 1;
  const rows = options.map((item, index) => {
    const featuredControl = multiple ? `<input type="radio" name="featuredDuration" ${item.featured ? 'checked' : ''} data-duration-featured="${index}" aria-label="将 ${escapeHtml(item.label)} 设为图片视觉重点"/>` : '';
    return `<div class="duration-row${multiple ? '' : ' duration-row-single'}">${featuredControl}<input class="text-input" data-duration-label="${index}" value="${escapeHtml(item.label)}" aria-label="时间选项 ${index + 1}"/><button class="mini-button" data-remove-duration="${index}" aria-label="删除时间选项 ${index + 1}" type="button">×</button></div>`;
  }).join('');
  const help = multiple ? '重点只影响图片中的视觉强调，不代表购买选择。' : '只有一个时间时，图片使用单时间样式。';
  return `<div class="field-group"><label>时间选项（最多 3 个）</label><div class="stack">${rows}<button class="button button-ghost full" data-add-duration type="button" ${options.length >= 3 ? 'disabled' : ''}>+ 添加时间选项</button></div><div class="field-help">可设置 1、2 或 3 个时间选项。${help}</div></div>`;
}

function renderFeatureEditor(card) {
  const features = card.data.features || [];
  return `<div class="field-group"><label>核心特点（建议 3 项）</label><div class="stack">${features.map((item, index) => `<div class="feature-row"><select class="icon-select" data-feature-icon="${index}" aria-label="核心特点图标 ${index + 1}"><option value="relax" ${item.icon === 'relax' ? 'selected' : ''}>舒</option><option value="body" ${item.icon === 'body' ? 'selected' : ''}>身</option><option value="adjust" ${item.icon === 'adjust' ? 'selected' : ''}>调</option></select><input class="text-input" data-feature-label="${index}" value="${escapeHtml(item.label)}" aria-label="核心特点文字 ${index + 1}"/><span class="field-counter${(String(item.label || '').trim().length < 2 || String(item.label || '').trim().length > 6) ? ' is-warning' : ''}" data-counter-for="${index}">${String(item.label || '').trim().length}/6</span></div>`).join('')}</div></div>`;
}

function renderClosePromiseEditor(card) {
  const promises = card.data.promises || [];
  return `<div class="field-group"><label>两项核心承诺</label><div class="stack">${promises.map((item, index) => `<div class="feature-row"><span class="locked-swatch" aria-hidden="true">${index + 1}</span><input class="text-input" data-close-label="${index}" value="${escapeHtml(item.label)}" aria-label="承诺标题 ${index + 1}"/></div>`).join('')}</div><div class="field-help">编辑两项核心承诺；“少推销、尊重体感”等服务原则放在项目详情和服务标准中。预约 Dock、Logo 水印和版式保持锁定。</div></div>`;
}

function renderCompareRowsEditor(card) {
  const rows = card.data.rows || [];
  const kinds = COMPARE_ROW_KINDS.map((item) => `<option value="${item.id}">${escapeHtml(item.label)}</option>`).join('');
  const markup = rows.map((row, index) => `<div class="compare-row-editor"><select class="select-control" data-row-kind="${index}" aria-label="第 ${index + 1} 行类型">${kinds.replace(`value="${row.kind}"`, `value="${row.kind}" selected`)}</select><input class="text-input" data-row-current="${index}" value="${escapeHtml(row.current || '')}" aria-label="左列第 ${index + 1} 行"/><input class="text-input" data-row-other="${index}" value="${escapeHtml(row.other || '')}" aria-label="右列第 ${index + 1} 行"/></div>`).join('');
  return `<div class="field-group"><label>三行对比内容</label><div class="stack">${markup}</div><div class="field-help">行类型决定中间图标；左右两列等权，不做优劣判断。</div></div>`;
}

function renderDecorEditor(card) {
  const slots = getDecorSlots(card.type);
  if (!slots.length) return '';
  const assets = propManifest[project.projectId] || [];
  const rows = slots.map((slot) => {
    const current = project.decor?.[slot.id] || {};
    const options = ['<option value="">未配置</option>', ...assets.map((asset) => `<option value="${escapeHtml(asset.src)}" ${asset.src === current.src ? 'selected' : ''}>${escapeHtml(asset.label || asset.id)}</option>`)].join('');
    const layout = current.src ? getDecorLayout(slot, current) : null;
    const maxScale = getDecorMaxScale(slot);
    const controls = layout ? `<div class="decor-controls"><label>缩放 <input class="number-input" type="range" min="${DECOR_SCALE_MIN}" max="${maxScale}" step="0.01" value="${layout.scale}" data-decor-scale="${slot.id}"/><span class="decor-scale-readout" data-decor-scale-readout="${slot.id}">${layout.scale.toFixed(2)}</span></label><label>X <input class="number-input" type="number" min="${-Math.floor(layout.maxOffsetX)}" max="${Math.floor(layout.maxOffsetX)}" step="1" value="${layout.offsetX}" data-decor-offset-x="${slot.id}"/></label><label>Y <input class="number-input" type="number" min="${-Math.floor(layout.maxOffsetY)}" max="${Math.floor(layout.maxOffsetY)}" step="1" value="${layout.offsetY}" data-decor-offset-y="${slot.id}"/></label></div><div class="field-help">在预览里直接按住道具就能拖，X/Y 是相对默认位置的偏移；上限到摆放区边缘（X ±${Math.floor(layout.maxOffsetX)}px，Y ±${Math.floor(layout.maxOffsetY)}px），缩放最大 ${maxScale}。</div>` : '';
    return `<div class="field-group decor-slot"><label for="decor-${slot.id}">${escapeHtml(slot.label)}</label><select id="decor-${slot.id}" class="select-control" data-decor-src="${slot.id}">${options}</select>${controls}<div class="field-help">${assets.length ? '素材来自 assets/props 清单，只在本卡内渲染；摆放区已避让标题列和卡边。' : '本项目还没有素材，先在 assets/props 里配置。'}</div></div>`;
  }).join('');
  return `<div class="panel-intro"><span class="eyebrow">PROJECT PROPS</span><p>每个项目最多两件道具：封面主道具、人群页顶部道具。道具在各自的摆放区内可自由拖动、放大，越界会自动夹住；封面放了道具，那枚大 Logo 水印会自动让位。</p></div>${rows}`;
}

function renderThemePanel() {
  const themeFields = [['coffee', '深咖品牌色'], ['cream', '暖奶油背景'], ['gold', '浅米金结构色'], ['midCoffee', '中咖辅助色']];
  return `<div class="panel-intro"><span class="eyebrow">BRAND MASTER V3</span><p>四张背景来自同一组绘制型材质资产。颜色锁定，保证纸张、纸雕、暖光和深咖色域始终属于同一套图。</p></div>${themeFields.map(([key, label]) => `<div class="field-group color-row"><div><span class="swatch-label">${label}</span><div class="field-help">${project.theme[key]} · 已锁定</div></div><span class="locked-swatch" style="--swatch:${project.theme[key]}" aria-label="${label}，${project.theme[key]}，已锁定"></span></div>`).join('')}<div class="field-group master-note"><div class="field-label">绘制材质母版</div><div class="field-help">后续如需新配色，会新增一套完整材质母版；当前项目不接受任意颜色重着色。</div></div>`;
}

function renderMaterialPanel() {
  const cards = ['图一｜深咖品牌区与暖光纸雕', '图二｜右侧深咖功能区', '图三｜项目对比与选择', '图四｜暖白收束与门店承诺'];
  const selected = project.material.ribbonProfile;
  const choices = RIBBON_MASTERS.map((item) => `<button class="material-choice ${item.id === selected ? 'is-selected' : ''}" data-ribbon-profile="${item.id}" aria-pressed="${item.id === selected}" type="button"><span class="material-choice-preview" aria-hidden="true"><img src="${escapeHtml(item.preview)}" alt=""/></span><span class="material-choice-copy"><span class="material-choice-title">${escapeHtml(item.label)}</span><span class="material-choice-description">${escapeHtml(item.description)}</span></span>${item.id === selected ? '<span class="material-choice-status">当前使用</span>' : ''}</button>`).join('');
  return `<div class="panel-intro"><span class="eyebrow">PAINTED MATERIAL V3.5</span><p>背景来自一张四卡连续的绘制母版；切换只替换底部纸带，纸纹、色域、Logo 和内容安全区保持一致。</p></div><div class="field-group"><label>绘制纸带方案</label><div class="material-choice-grid" role="group" aria-label="绘制纸带方案">${choices}</div><div class="field-help">五套正式方案的区别集中在底部纸带：正式 A 为默认，另外四套保留不同的起伏节奏、折面阴影和高光强度。图一到图四仍保持同一张全景母版连续裁切。</div></div><div class="field-group"><label>当前材质母版</label><div class="master-note"><div class="field-label">咖棕纸雕｜四卡连续母版</div><div class="field-help">纸张纤维、深咖色域、顶部暖光与枝影已经固定。文字、项目、时长和图标保持可编辑。</div></div></div><ol class="material-card-list">${cards.map((item) => `<li>${item}</li>`).join('')}</ol><div class="field-help">图三保留背景过渡；图四叠加门店承诺前景，纸带和安全区继续锁定。</div>`;
}

function renderLayersPanel(card) {
  const layers = getLayersForCard(card);
  return `<div class="panel-intro"><span class="eyebrow">SEMANTIC LAYERS</span><p>Logo、字体、波浪和安全边距属于锁定资产。内容图层可以隐藏，便于做不同平台版本。</p></div><div class="layer-list">${layers.map((layer) => `<div class="layer-item ${layer.locked ? 'is-locked' : ''}"><div><div class="layer-name">${escapeHtml(layer.label)}</div><div class="layer-meta">${layer.locked ? '系统锁定' : layer.type}</div></div><label class="layer-toggle"><input type="checkbox" data-layer-id="${layer.id}" ${layer.visible ? 'checked' : ''} ${layer.locked ? 'disabled' : ''}/>显示</label></div>`).join('')}</div>`;
}

function seamGuideOverlay() {
  if (!showSeamGuides || (previewMode !== 'panorama' && previewMode !== 'background')) return '';
  const previewCount = previewMode === 'background' ? 4 : project.cards.length;
  const guides = Array.from({ length: Math.max(0, previewCount - 1) }, (_, index) => {
    const x = (index + 1) * 1920;
    return `<g data-seam-guide="${index + 1}"><line x1="${x}" y1="0" x2="${x}" y2="1080" stroke="#C1A58A" stroke-width="2" stroke-dasharray="10 12" opacity="0.92"/><text x="${x + 18}" y="58" fill="#6F5540" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="22">接缝 ${index + 1}</text></g>`;
  }).join('');
  return `<g data-seam-guides="true">${guides}</g>`;
}

function safeAreaOverlay() {
  if (!showSafeArea) return '';
  const activeIndex = Math.max(0, project.cards.findIndex((item) => item.id === project.activeCardId));
  const count = previewMode === 'single' ? 1 : previewMode === 'background' ? 4 : project.cards.length;
  const startX = previewMode === 'single' ? activeIndex * 1920 : 0;
  const width = count * 1920;
  const scale = width / 1920;
  const labelX = startX + 24 * scale;
  const labelY = 782 - 4 * scale;
  const chipWidth = 236 * scale;
  const chipHeight = 40 * scale;
  return `<g data-safe-guide="true"><line x1="${startX}" y1="800" x2="${startX + width}" y2="800" stroke="#533E2E" stroke-width="3" vector-effect="non-scaling-stroke" stroke-dasharray="${10 * scale} ${8 * scale}" opacity="0.8"/><rect x="${labelX - 8 * scale}" y="${labelY - 28 * scale}" width="${chipWidth}" height="${chipHeight}" rx="${8 * scale}" fill="#EBD8C3" opacity="0.9"/><text x="${labelX}" y="${labelY}" fill="#533E2E" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="${22 * scale}">正文安全线 Y=800</text></g>`;
}

function debugSlotOverlay() {
  if (!DEBUG_SLOTS) return '';
  const card = activeCard();
  const slots = getDecorSlots(card.type);
  if (!slots.length) return '';
  const index = Math.max(0, project.cards.findIndex((item) => item.id === card.id));
  const offsetX = index * 1920;
  const scale = previewMode === 'single' ? 1 : project.cards.length;
  return slots.map((slot) => `<g data-debug-slot="${slot.id}" transform="translate(${offsetX} 0)"><rect x="${slot.area.x}" y="${slot.area.y}" width="${slot.area.width}" height="${slot.area.height}" fill="none" stroke="#533E2E" stroke-width="2" vector-effect="non-scaling-stroke" stroke-dasharray="${8 * scale} ${8 * scale}" opacity="0.85"/><text x="${slot.area.x + 8 * scale}" y="${slot.area.y + 24 * scale}" fill="#533E2E" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="${20 * scale}">${slot.id} 摆放区</text></g>`).join('');
}

function withSeamGuides(svg) {
  return svg.replace('</svg>', `${seamGuideOverlay()}${safeAreaOverlay()}${debugSlotOverlay()}</svg>`);
}

async function renderPreview() {
  const renderId = ++previewRenderId;
  const host = $('#previewHost');
  host.classList.toggle('panorama', previewMode === 'panorama' || previewMode === 'background');
  host.setAttribute('aria-busy', 'true');
  host.innerHTML = '<div class="preview-loading" role="status">正在载入绘制材质…</div>';
  syncPreviewModeButtons();
  syncSinglePreviewNavigation();
  const svg = previewMode === 'panorama' ? renderProject(project) : previewMode === 'background' ? renderSeriesBackground(project, 4) : sliceCard(project, project.cards.findIndex((card) => card.id === project.activeCardId));
  // Preview and export must use the same prepared SVG. This prevents file://
  // previews from silently losing image resources or showing a different asset set.
  let prepared;
  try {
    prepared = await prepareSvg(withSeamGuides(svg));
  } catch (error) {
    if (renderId !== previewRenderId) return;
    host.setAttribute('aria-busy', 'false');
    host.innerHTML = '<div class="preview-loading is-error" role="alert">材质载入失败，请刷新后重试。</div>';
    console.error('预览材质载入失败。', error);
    return;
  }
  if (renderId !== previewRenderId) return;
  host.innerHTML = prepared;
  host.setAttribute('aria-busy', 'false');
  $('#previewTitle').textContent = previewMode === 'panorama' ? '连续套图预览' : previewMode === 'background' ? '四卡背景预览' : `当前单卡 · 第 ${project.cards.findIndex((card) => card.id === project.activeCardId) + 1} 张`;
  $('#toggleSeamGuides').setAttribute('aria-pressed', String(showSeamGuides));
  $('#toggleSeamGuides').classList.toggle('is-active', showSeamGuides);
  $('#toggleSeamGuides').textContent = showSeamGuides ? '隐藏接缝参考线' : '显示接缝参考线';
  const safeButton = $('#toggleSafeArea');
  if (safeButton) {
    safeButton.setAttribute('aria-pressed', String(showSafeArea));
    safeButton.classList.toggle('is-active', showSafeArea);
    safeButton.textContent = showSafeArea ? '隐藏安全区参考线' : '显示安全区参考线';
  }
}

function renderDiagnostics() {
  const { errors, warnings, seams } = getDiagnostics(project);
  const html = [...errors.map((item) => `<div class="diagnostic-error">${escapeHtml(item)}</div>`), ...warnings.map((item) => `<div class="diagnostic-warning">${escapeHtml(item)}</div>`)].join('');
  const seamInfo = seams.valid ? `V3 材质母版检查：${seams.seams.length || 0} 个接缝由同一组绘制背景与固定裁切顺序管理。` : '材质母版检查未通过。';
  $('#diagnostics').innerHTML = html || `<div>${seamInfo}</div>`;
}

function renderCards() {
  $('#cardCountBadge').textContent = `${project.cards.length} / 4`;
  $('#cardList').innerHTML = project.cards.map((card, index) => `<article class="card-item ${card.id === project.activeCardId ? 'is-active' : ''}" data-card-id="${escapeHtml(card.id)}" tabindex="0" aria-label="第 ${index + 1} 张，${escapeHtml(card.title)}"><div class="card-item-head"><button class="card-item-title" data-select-card="${escapeHtml(card.id)}" type="button"><strong>${escapeHtml(card.title)}</strong><span>${escapeHtml(getTemplateLabel(card.type))}</span></button></div><div class="card-item-footer"><label class="card-visible"><input type="checkbox" data-card-visible="${escapeHtml(card.id)}" ${card.visible ? 'checked' : ''}/> 预览显示</label></div></article>`).join('');
  const actions = $('.card-actions-top');
  if (actions) {
    const full = project.cards.length >= 4;
    actions.hidden = full;
    const select = $('#newCardType');
    if (select) {
      select.disabled = full || project.cards.length < 4;
      if (!full) select.value = FIXED_CARD_SEQUENCE[project.cards.length];
    }
  }
}

function renderAll() {
  renderProjectSelector();
  renderTabPanel();
  renderPreview();
  renderCards();
  renderDiagnostics();
}

function updateCardValue(path, value) {
  const card = activeCard();
  const keys = path.split('.');
  let cursor = card;
  keys.slice(0, -1).forEach((key) => { if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {}; cursor = cursor[key]; });
  cursor[keys.at(-1)] = value;
  commit(false);
}

const FIXED_CARD_SEQUENCE = ['cover', 'audience', 'compare', 'close'];

function addCard(type) {
  if (project.cards.length >= FIXED_CARD_SEQUENCE.length) return notify('四张固定卡片已经齐全。');
  const expectedType = FIXED_CARD_SEQUENCE[project.cards.length];
  if (type !== expectedType) return notify(`第 ${project.cards.length + 1} 张固定为“${getTemplateLabel(expectedType)}”，请按顺序添加。`);
  const card = createDefaultCard(expectedType, project.cards.length);
  project.cards.push(card);
  project.activeCardId = card.id;
  commit(true);
}

// 预览里直接拖道具：拖动期间只给 SVG 分组加位移，松手才写数据、记一次撤销。
// 坐标换算走 svg 的屏幕矩阵，单卡缩放到多大都能对上；越界按摆放区实时夹紧。
let decorDrag = null;

function decorDragStart(event) {
  if (previewMode !== 'single' || (event.button !== undefined && event.button !== 0)) return;
  const host = $('#previewHost');
  const group = event.target.closest?.('[data-decor-slot]');
  if (!host || !group) return;
  const slotId = group.getAttribute('data-decor-slot');
  const entry = project.decor?.[slotId];
  const slot = getDecorSlot(slotId);
  const svg = host.querySelector('svg');
  const matrix = svg?.getScreenCTM();
  if (!entry || !slot || !matrix) return;
  const layout = getDecorLayout(slot, entry);
  event.preventDefault();
  decorDrag = {
    slotId,
    group,
    entry,
    pointerId: event.pointerId,
    startClientX: event.clientX,
    startClientY: event.clientY,
    startOffsetX: layout.offsetX,
    startOffsetY: layout.offsetY,
    maxOffsetX: layout.maxOffsetX,
    maxOffsetY: layout.maxOffsetY,
    pxToUserX: 1 / matrix.a,
    pxToUserY: 1 / matrix.d,
    moved: false,
  };
  group.classList.add('is-dragging');
  window.addEventListener('pointermove', decorDragMove);
  window.addEventListener('pointerup', decorDragEnd);
  window.addEventListener('pointercancel', decorDragEnd);
}

function decorDragMove(event) {
  if (!decorDrag || event.pointerId !== decorDrag.pointerId) return;
  event.preventDefault();
  const deltaX = (event.clientX - decorDrag.startClientX) * decorDrag.pxToUserX;
  const deltaY = (event.clientY - decorDrag.startClientY) * decorDrag.pxToUserY;
  const nextX = Math.min(decorDrag.maxOffsetX, Math.max(-decorDrag.maxOffsetX, decorDrag.startOffsetX + deltaX));
  const nextY = Math.min(decorDrag.maxOffsetY, Math.max(-decorDrag.maxOffsetY, decorDrag.startOffsetY + deltaY));
  decorDrag.nextOffsetX = nextX;
  decorDrag.nextOffsetY = nextY;
  if (Math.abs(deltaX) + Math.abs(deltaY) > 1) decorDrag.moved = true;
  decorDrag.group.setAttribute('transform', `translate(${(nextX - decorDrag.startOffsetX).toFixed(1)} ${(nextY - decorDrag.startOffsetY).toFixed(1)})`);
}

function decorDragEnd(event) {
  if (!decorDrag || event.pointerId !== decorDrag.pointerId) return;
  const drag = decorDrag;
  decorDrag = null;
  window.removeEventListener('pointermove', decorDragMove);
  window.removeEventListener('pointerup', decorDragEnd);
  window.removeEventListener('pointercancel', decorDragEnd);
  drag.group.classList.remove('is-dragging');
  if (!drag.moved) return;
  drag.entry.offsetX = Math.round(drag.nextOffsetX ?? drag.startOffsetX);
  drag.entry.offsetY = Math.round(drag.nextOffsetY ?? drag.startOffsetY);
  commit(true);
}

function handlePanelInput(event) {
  const target = event.target;
  const card = activeCard();
  if (target.matches('[data-project-path]')) {
    updatePath(project, target.dataset.projectPath, target.value);
    if (target.dataset.projectPath === 'brand.name') project.projectTitle = target.value || project.projectTitle;
    commit(false);
  } else if (target.matches('[data-card-path]')) {
    updateCardValue(target.dataset.cardPath, target.value);
  } else if (target.matches('[data-list-path]')) {
    const list = target.dataset.listPath.split('.').reduce((value, key) => value[key], card);
    list[Number(target.dataset.index)] = target.value;
    commit(false);
  } else if (target.matches('[data-duration-label]')) {
    card.data.durationOptions[Number(target.dataset.durationLabel)].label = target.value;
    commit(false);
  } else if (target.matches('[data-feature-label]')) {
    card.data.features[Number(target.dataset.featureLabel)].label = target.value;
    const counter = target.closest('.feature-row')?.querySelector('.field-counter');
    if (counter) {
      const length = target.value.trim().length;
      counter.textContent = `${length}/6`;
      counter.classList.toggle('is-warning', length < 2 || length > 6);
    }
    commit(false);
  } else if (target.matches('[data-close-label]')) {
    card.data.promises[Number(target.dataset.closeLabel)].label = target.value;
    commit(false);
  } else if (target.matches('[data-row-current]')) {
    card.data.rows[Number(target.dataset.rowCurrent)].current = target.value;
    commit(false);
  } else if (target.matches('[data-row-other]')) {
    card.data.rows[Number(target.dataset.rowOther)].other = target.value;
    commit(false);
  } else if (target.matches('[data-decor-scale], [data-decor-offset-x], [data-decor-offset-y]')) {
    const slotId = target.dataset.decorScale || target.dataset.decorOffsetX || target.dataset.decorOffsetY;
    const entry = project.decor?.[slotId];
    const slot = getDecorSlot(slotId);
    if (!entry || !slot) return;
    const maxScale = getDecorMaxScale(slot);
    if (target.dataset.decorScale) entry.scale = Math.min(maxScale, Math.max(DECOR_SCALE_MIN, Number(target.value)));
    const layout = getDecorLayout(slot, entry);
    if (target.dataset.decorScale) {
      // 缩放后可用位移会变，旧偏移要跟着收回区内，否则滑块会显示一个越界值。
      entry.offsetX = Math.round(layout.offsetX);
      entry.offsetY = Math.round(layout.offsetY);
      entry.scale = layout.scale;
      const readout = document.querySelector(`[data-decor-scale-readout="${slotId}"]`);
      if (readout) readout.textContent = layout.scale.toFixed(2);
      const xInput = document.querySelector(`[data-decor-offset-x="${slotId}"]`);
      const yInput = document.querySelector(`[data-decor-offset-y="${slotId}"]`);
      if (xInput) { const limit = Math.floor(layout.maxOffsetX); xInput.min = String(-limit); xInput.max = String(limit); xInput.value = String(entry.offsetX); }
      if (yInput) { const limit = Math.floor(layout.maxOffsetY); yInput.min = String(-limit); yInput.max = String(limit); yInput.value = String(entry.offsetY); }
    }
    if (target.dataset.decorOffsetX) entry.offsetX = Math.round(Math.min(layout.maxOffsetX, Math.max(-layout.maxOffsetX, Number(target.value))));
    if (target.dataset.decorOffsetY) entry.offsetY = Math.round(Math.min(layout.maxOffsetY, Math.max(-layout.maxOffsetY, Number(target.value))));
    commit(false);
  }
}

function handlePanelChange(event) {
  const target = event.target;
  const card = activeCard();
  if (target.matches('[data-layer-id]')) {
    toggleLayer(card, target.dataset.layerId, target.checked);
    commit(true);
  } else if (target.matches('[data-duration-featured]')) {
    card.data.durationOptions.forEach((item, index) => { item.featured = index === Number(target.dataset.durationFeatured); });
    commit(true);
  } else if (target.matches('[data-feature-icon]')) {
    card.data.features[Number(target.dataset.featureIcon)].icon = target.value;
    commit(true);
  } else if (target.matches('[data-row-kind]')) {
    card.data.rows[Number(target.dataset.rowKind)].kind = target.value;
    commit(false);
  } else if (target.matches('[data-decor-src]')) {
    const slotId = target.dataset.decorSrc;
    if (!target.value) {
      if (project.decor) delete project.decor[slotId];
    } else {
      const previous = project.decor?.[slotId] || {};
      project.decor = project.decor || {};
      project.decor[slotId] = {
        src: target.value,
        scale: previous.scale ?? 1,
        offsetX: previous.offsetX ?? 0,
        offsetY: previous.offsetY ?? 0,
      };
    }
    commit(true);
  }
}

function handlePanelClick(event) {
  const target = event.target.closest('button');
  if (!target) return;
  const card = activeCard();
  if (target.matches('[data-add-duration]')) {
    card.data.durationOptions.push({ label: `${60 + card.data.durationOptions.length * 30}分钟`, featured: false });
    commit(true);
  } else if (target.matches('[data-remove-duration]')) {
    const index = Number(target.dataset.removeDuration);
    card.data.durationOptions.splice(index, 1);
    if (!card.data.durationOptions.length) card.data.durationOptions.push({ label: '60分钟', featured: false });
    commit(true);
  } else if (target.matches('[data-add-list]')) {
    const list = target.dataset.addList.split('.').reduce((value, key) => value[key], card);
    list.push('新内容');
    commit(true);
  } else if (target.matches('[data-remove-list]')) {
    const list = target.dataset.removeList.split('.').reduce((value, key) => value[key], card);
    list.splice(Number(target.dataset.index), 1);
    commit(true);
  } else if (target.matches('[data-swap-compare]')) {
    swapCompareCard(card);
    commit(true);
    notify('已互换左右项目。');
  }
}

function handleCardClick(event) {
  const target = event.target.closest('[data-select-card], [data-card-visible]');
  if (!target) return;
  if (target.dataset.selectCard) {
    project.activeCardId = target.dataset.selectCard;
    activeTab = 'content';
    document.querySelectorAll('[data-tab]').forEach((item) => {
      const active = item.dataset.tab === activeTab;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
    });
    commit(true);
  } else if (target.dataset.cardVisible) {
    const card = project.cards.find((item) => item.id === target.dataset.cardVisible);
    card.visible = target.checked;
    commit(false);
  }
}

async function importProject(file) {
  try {
    const imported = normalizeProject(JSON.parse(await file.text()));
    const projectId = `custom-${Date.now()}`;
    const projectTitle = imported.projectTitle || imported.cards?.[0]?.data?.projectName || '导入项目';
    imported.projectId = projectId;
    imported.projectTitle = projectTitle;
    saveCustomProjects([...getCustomProjects(), { id: projectId, title: projectTitle }]);
    project = imported;
    undoStack = [];
    lastSnapshot = null;
    localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
    commit(true);
    notify('项目 JSON 已导入为新的自定义项目。');
  } catch (error) {
    notify(`导入失败：${error.message}`);
  }
}

document.addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (tab) {
    activeTab = tab.dataset.tab;
    document.querySelectorAll('[data-tab]').forEach((item) => { item.classList.toggle('is-active', item === tab); item.setAttribute('aria-selected', item === tab ? 'true' : 'false'); });
    renderTabPanel();
    return;
  }
  const mode = event.target.closest('[data-preview-mode]');
  if (mode) {
    previewMode = mode.dataset.previewMode;
    renderPreview();
    return;
  }
  const previewNav = event.target.closest('[data-preview-nav]');
  if (previewNav && previewMode === 'single') {
    navigateSinglePreview(previewNav.dataset.previewNav);
    return;
  }
  if (event.target.closest('#toggleSeamGuides')) { showSeamGuides = !showSeamGuides; renderPreview(); return; }
  if (event.target.closest('#toggleSafeArea')) { showSafeArea = !showSafeArea; renderPreview(); return; }
  if (event.target.closest('#undoProject')) { undoProject(); return; }
  if (event.target.closest('#copyProject')) { copyCurrentProject(); return; }
  if (event.target.closest('#addCard')) { addCard($('#newCardType').value); return; }
  if (event.target.closest('#resetProject')) { resetCurrentProject(); return; }
  if (event.target.closest('#createBlankProject')) { createNewProject(); return; }
  const projectSelector = event.target.closest('#projectSelector');
  if (projectSelector) { switchProject(projectSelector.value); return; }
  if (event.target.closest('#exportJson')) { exportJson(project, serializeProject); notify('项目 JSON 已生成。'); return; }
  if (event.target.closest('#exportSvg')) { exportSvg(project, previewMode === 'background' ? 'background' : 'panorama').then(() => notify('SVG 源稿已生成。')).catch((error) => notify(`导出失败：${error.message}`)); return; }
  if (event.target.closest('#exportCurrentPng')) { exportPng(project, 'card', project.cards.findIndex((card) => card.id === project.activeCardId)).then(() => notify('当前卡 PNG 已生成.')).catch((error) => notify(error.message)); return; }
  if (event.target.closest('#exportPanoramaPng')) { exportPng(project, previewMode === 'background' ? 'background' : 'panorama').then(() => notify(previewMode === 'background' ? '四卡背景 PNG 已生成。' : '整套 PNG 已生成。')).catch((error) => notify(error.message)); return; }
  if (event.target.closest('#exportThumb')) { exportThumbnail(project, project.cards.findIndex((card) => card.id === project.activeCardId)).then(() => notify('缩略图已生成。')).catch((error) => notify(error.message)); return; }
  if (event.target.closest('#exportManifest')) { exportManifest(project); notify('导出清单已生成。'); return; }
  const ribbonProfile = event.target.closest('[data-ribbon-profile]');
  if (ribbonProfile) {
    project.material.ribbonProfile = ribbonProfile.dataset.ribbonProfile;
    commit(true);
    notify('已切换绘制纸带方案。');
    return;
  }
  handlePanelClick(event);
  handleCardClick(event);
});

$('#previewHost').addEventListener('pointerdown', decorDragStart);
$('#tabPanel').addEventListener('input', handlePanelInput);
$('#tabPanel').addEventListener('change', handlePanelChange);
$('#projectSelector').addEventListener('change', (event) => { switchProject(event.target.value); });
$('#importJson').addEventListener('change', (event) => { if (event.target.files[0]) importProject(event.target.files[0]); event.target.value = ''; });
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    event.preventDefault();
    undoProject();
    return;
  }
  if (previewMode !== 'single' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement?.tagName)) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); navigateSinglePreview('prev'); }
  if (event.key === 'ArrowRight') { event.preventDefault(); navigateSinglePreview('next'); }
});
initializeProject();
