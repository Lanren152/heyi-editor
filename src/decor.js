// 项目道具（子素材位）：每个项目最多两件透明 PNG，按卡型放进一个「摆放区」。
// 摆放区是一块避让过的活动范围，不是固定槽位：道具可在区内移动、放大到区边为止，
// 夹紧按渲染框计算（不按透明像素算），所以永远不会压到正文、标题列或卡边。
export const DECOR_ASSET_PREFIX = 'assets/props/';
export const DECOR_SCALE_MIN = 0.5;

const COVER_AREA = Object.freeze({ x: 64, y: 100, width: 736, height: 840 });
const AUDIENCE_AREA = Object.freeze({ x: 700, y: 40, width: 540, height: 320 });

export const DECOR_SLOTS = Object.freeze({
  cover: Object.freeze([
    Object.freeze({ id: 'cover-main', label: '封面主道具', area: COVER_AREA, base: Object.freeze({ width: 500, height: 520 }) }),
  ]),
  audience: Object.freeze([
    Object.freeze({ id: 'audience-top', label: '人群页顶部道具', area: AUDIENCE_AREA, base: Object.freeze({ width: 360, height: 240 }) }),
  ]),
  compare: Object.freeze([]),
  close: Object.freeze([]),
});

export function getDecorSlots(type) {
  return DECOR_SLOTS[type] || [];
}

export function hasDecor(project, type) {
  return getDecorSlots(type).some((slot) => Boolean(project.decor?.[slot.id]?.src));
}

export function getDecorSlot(slotId) {
  return Object.values(DECOR_SLOTS).flat().find((slot) => slot.id === slotId) || null;
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

// 缩放上限由摆放区决定：再放大，渲染框就会越界，所以滑块到区边就封顶。
export function getDecorMaxScale(slot) {
  if (!slot) return 1;
  return round2(Math.min(slot.area.width / slot.base.width, slot.area.height / slot.base.height));
}

// 渲染框在摆放区内居中为默认位置；X/Y 是相对默认位置的像素偏移。
// 返回值同时给出偏移上限，界面滑块、拖拽、JSON 导入都走同一套边界。
export function getDecorLayout(slot, item = {}) {
  const maxScale = getDecorMaxScale(slot);
  const scale = clamp(item.scale, DECOR_SCALE_MIN, maxScale, 1);
  const width = slot.base.width * scale;
  const height = slot.base.height * scale;
  const maxOffsetX = Math.max(0, (slot.area.width - width) / 2);
  const maxOffsetY = Math.max(0, (slot.area.height - height) / 2);
  const offsetX = clamp(item.offsetX, -maxOffsetX, maxOffsetX, 0);
  const offsetY = clamp(item.offsetY, -maxOffsetY, maxOffsetY, 0);
  return {
    scale,
    width,
    height,
    maxOffsetX,
    maxOffsetY,
    offsetX,
    offsetY,
    x: slot.area.x + maxOffsetX + offsetX,
    y: slot.area.y + maxOffsetY + offsetY,
  };
}

export function isValidDecorSrc(src) {
  const value = String(src || '');
  if (!value.startsWith(DECOR_ASSET_PREFIX)) return false;
  if (value.includes('..')) return false;
  return /^assets\/props\/[A-Za-z0-9._\-\/一-龥]+\.(png|webp)$/i.test(value);
}

// 只保留已知摆放区、合法本地素材和区内坐标；导入的 JSON 改不坏版式。
export function normalizeDecor(input) {
  const output = {};
  if (!input || typeof input !== 'object') return output;
  Object.entries(input).forEach(([slotId, item]) => {
    const slot = getDecorSlot(slotId);
    if (!slot || !item || typeof item !== 'object') return;
    if (!isValidDecorSrc(item.src)) return;
    const layout = getDecorLayout(slot, { scale: item.scale, offsetX: item.offsetX, offsetY: item.offsetY });
    // 偏移存整数，先向下取整上限再夹紧：放大到区边时上限可能只有零点几像素，
    // 四舍五入会把值推回区外。
    const limitX = Math.floor(layout.maxOffsetX);
    const limitY = Math.floor(layout.maxOffsetY);
    output[slotId] = {
      src: String(item.src),
      scale: round2(layout.scale),
      offsetX: clamp(Math.round(layout.offsetX), -limitX, limitX, 0),
      offsetY: clamp(Math.round(layout.offsetY), -limitY, limitY, 0),
    };
  });
  return output;
}

function escapeXml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function renderDecor(project, card) {
  if ((card.hiddenLayers || []).includes('decor')) return '';
  const slots = getDecorSlots(card.type);
  if (!slots.length) return '';
  const markup = slots.map((slot) => {
    const item = project.decor?.[slot.id];
    if (!item?.src) return '';
    const layout = getDecorLayout(slot, item);
    const { x, y, width, height } = layout;
    const centerX = x + width / 2;
    const bottomY = y + height - 4;
    return `<g data-decor-slot="${slot.id}" data-decor-src="${escapeXml(item.src)}" data-decor-scale="${layout.scale.toFixed(2)}"><ellipse cx="${centerX.toFixed(1)}" cy="${bottomY.toFixed(1)}" rx="${(width * 0.3).toFixed(1)}" ry="10" fill="${project.theme.coffee}" opacity="0.16" filter="url(#decorContactShadow)"/><image href="${escapeXml(item.src)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" preserveAspectRatio="xMidYMax meet"/></g>`;
  }).join('');
  return markup ? `<g data-decor-layer="project-props">${markup}</g>` : '';
}
