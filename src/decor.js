// 项目道具（子素材位）：每个项目自带 1–3 件透明 PNG，按卡型放进固定槽位。
// 槽位只在本卡内渲染，距卡片边缘保留安全距离，永不跨接缝。
export const DECOR_ASSET_PREFIX = 'assets/props/';

export const DECOR_SLOTS = Object.freeze({
  cover: Object.freeze([
    Object.freeze({ id: 'cover-main', label: '封面左侧主道具位', x: 120, y: 260, width: 500, height: 520 }),
  ]),
  audience: Object.freeze([
    Object.freeze({ id: 'audience-top', label: '人群页顶部道具位', x: 820, y: 50, width: 400, height: 270 }),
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

export function isValidDecorSrc(src) {
  const value = String(src || '');
  if (!value.startsWith(DECOR_ASSET_PREFIX)) return false;
  if (value.includes('..')) return false;
  return /^assets\/props\/[A-Za-z0-9._\-\/一-龥]+\.(png|webp)$/i.test(value);
}

// 只保留已知槽位和合法本地素材路径；缩放、偏移有硬边界，导入的 JSON 改不坏版式。
export function normalizeDecor(input) {
  const output = {};
  if (!input || typeof input !== 'object') return output;
  Object.entries(input).forEach(([slotId, item]) => {
    const slot = getDecorSlot(slotId);
    if (!slot || !item || typeof item !== 'object') return;
    if (!isValidDecorSrc(item.src)) return;
    output[slotId] = {
      src: String(item.src),
      scale: round2(clamp(item.scale, 0.7, 1.1, 1)),
      offsetX: Math.round(clamp(item.offsetX, -24, 24, 0)),
      offsetY: Math.round(clamp(item.offsetY, -24, 24, 0)),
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
    const scale = clamp(item.scale, 0.7, 1.1, 1);
    const width = slot.width * scale;
    const height = slot.height * scale;
    const x = slot.x + (slot.width - width) / 2 + clamp(item.offsetX, -24, 24, 0);
    const y = slot.y + (slot.height - height) / 2 + clamp(item.offsetY, -24, 24, 0);
    const centerX = x + width / 2;
    const bottomY = y + height - 4;
    return `<g data-decor-slot="${slot.id}" data-decor-src="${escapeXml(item.src)}"><ellipse cx="${centerX.toFixed(1)}" cy="${bottomY.toFixed(1)}" rx="${(width * 0.3).toFixed(1)}" ry="10" fill="${project.theme.coffee}" opacity="0.16" filter="url(#decorContactShadow)"/><image href="${escapeXml(item.src)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${width.toFixed(1)}" height="${height.toFixed(1)}" preserveAspectRatio="xMidYMax meet"/></g>`;
  }).join('');
  return markup ? `<g data-decor-layer="project-props">${markup}</g>` : '';
}
