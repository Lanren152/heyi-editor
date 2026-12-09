import {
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
  const projectId = project.projectId || 'gu-fa-song-jin';
  project.projectId = projectId;
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
  localStorage.setItem(projectStorageKey(projectId), serializeProject(project));
  if (projectId === 'gu-fa-song-jin') localStorage.setItem(STORAGE_KEY, serializeProject(project));
  $('#saveStatus').textContent = `已保存 ${new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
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
  const brandField = `<div class="field-group"><label for="project-brand-name">品牌店名</label><input class="text-input" id="project-brand-name" data-project-path="brand.name" value="${escapeHtml(project.brand.name || '')}"/></div>`;
  return `${brandField}<div class="panel-intro"><span class="eyebrow">${escapeHtml(template.label)}</span><p>${escapeHtml(template.description)}</p></div>${fields}${durationSection}${featureSection}${closeSection}<div class="field-help">中文文字保持可编辑 SVG。品牌 Logo、字体角色、绘制材质母版与安全边距由系统约束。</div>`;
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
  return `<div class="field-group"><label>核心特点（建议 3 项）</label><div class="stack">${features.map((item, index) => `<div class="feature-row"><select class="icon-select" data-feature-icon="${index}" aria-label="核心特点图标 ${index + 1}"><option value="relax" ${item.icon === 'relax' ? 'selected' : ''}>舒</option><option value="body" ${item.icon === 'body' ? 'selected' : ''}>身</option><option value="adjust" ${item.icon === 'adjust' ? 'selected' : ''}>调</option></select><input class="text-input" data-feature-label="${index}" value="${escapeHtml(item.label)}" aria-label="核心特点文字 ${index + 1}"/></div>`).join('')}</div></div>`;
}

function renderClosePromiseEditor(card) {
  const promises = card.data.promises || [];
  return `<div class="field-group"><label>两项核心承诺</label><div class="stack">${promises.map((item, index) => `<div class="feature-row"><span class="locked-swatch" aria-hidden="true">${index + 1}</span><input class="text-input" data-close-label="${index}" value="${escapeHtml(item.label)}" aria-label="承诺标题 ${index + 1}"/></div>`).join('')}</div><div class="field-help">编辑两项核心承诺；“少推销、尊重体感”等服务原则放在项目详情和服务标准中。预约 Dock、Logo 水印和版式保持锁定。</div></div>`;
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

function withSeamGuides(svg) {
  return svg.replace('</svg>', `${seamGuideOverlay()}</svg>`);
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
    commit(false);
  } else if (target.matches('[data-close-label]')) {
    card.data.promises[Number(target.dataset.closeLabel)].label = target.value;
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

$('#tabPanel').addEventListener('input', handlePanelInput);
$('#tabPanel').addEventListener('change', handlePanelChange);
$('#projectSelector').addEventListener('change', (event) => { switchProject(event.target.value); });
$('#importJson').addEventListener('change', (event) => { if (event.target.files[0]) importProject(event.target.files[0]); event.target.value = ''; });
document.addEventListener('keydown', (event) => {
  if (previewMode !== 'single' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(document.activeElement?.tagName)) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); navigateSinglePreview('prev'); }
  if (event.key === 'ArrowRight') { event.preventDefault(); navigateSinglePreview('next'); }
});
initializeProject();
