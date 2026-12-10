import { isLayerVisible } from './layers.js';
import { hasDecor, renderDecor } from './decor.js';

const W = 1920;
const H = 1080;
const TITLE_FONT = 'Noto Serif SC, STSong, SimSun, serif';
const BODY_FONT = 'Noto Sans SC, Microsoft YaHei, sans-serif';

// This is the exact path data from assets/logo/heyi-logo-primary-b1.svg.
// Keeping the approved B1.1-G geometry inline makes the editor preview deterministic
// under file:// while preserving the source asset as the canonical file.
const LOGO_RING_PATH = 'M1480 1814 A912 912 0 1 1 1936 1024';
const LOGO_MARK_TRANSFORM = 'translate(341.215 444.000) scale(1.468354)';
const LOGO_MARK_PATH = 'M 612 0 L 638 24 L 638 30 L 630 36 L 570 54 L 488 69 L 489 231 L 927 231 L 928 251 L 910 261 L 721 260 L 720 497 L 488 497 L 489 790 L 434 790 L 433 786 L 434 363 L 401 425 L 356 491 L 308 548 L 255 600 L 198 645 L 130 686 L 66 712 L 28 718 L 28 711 L 91 678 L 164 625 L 216 579 L 283 508 L 373 384 L 403 330 L 430 265 L 66 265 L 24 249 L 0 220 L 9 218 L 88 231 L 434 230 L 434 77 L 304 88 L 282 79 L 265 58 L 357 55 L 429 46 L 524 27 Z M 488 260 L 487 458 L 681 458 L 682 261 Z M 611 39 L 610 39 L 610 40 L 611 40 Z M 593 44 L 592 44 L 592 45 L 593 45 Z M 535 57 L 534 57 L 534 58 L 535 58 Z M 9 221 L 8 221 L 8 222 L 9 222 Z M 25 225 L 24 225 L 24 226 L 25 226 Z M 47 229 L 46 229 L 46 230 L 47 230 Z M 422 294 L 421 294 L 421 295 L 422 295 Z M 435 362 L 434 362 L 434 363 L 435 363 Z M 202 594 L 201 594 L 201 595 L 202 595 Z';

// 兜底版式参数。正常路径走 project.artDirection.referenceV2.referenceAlignment，
// 这里只在项目数据缺失时生效 —— 数值必须与 state.js 的 DEFAULT_ART_DIRECTION 保持一致。
const FALLBACK_ALIGNMENT = {
  cover: { titleWidthRatio: 0.50, lockupScale: 1.18, contentRowY: 438, titleX: 880, contentShiftX: -86, detailBulletOffset: 240, durationOffsetX: -62, titleY: 470, titleSize: 136, titleWeight: 520, titleLetterSpacing: 7, dividerY: 540, detailY: 676, detailSize: 48, detailWeight: 460, detailLetterSpacing: 3 },
  audience: { contentX: 230, leadY: 392, mainY: 560, dividerY: 650, scenarioY: 740, leadSize: 62, mainSize: 128, scenarioSize: 34, leadWeight: 420, mainWeight: 540, leadLetterSpacing: 2, mainLetterSpacing: 5.2, scenarioLetterSpacing: 1.4, dividerWidth: 820, panelWidth: 545, featureTextSize: 46, featureWeight: 500, featureLetterSpacing: 2.2 },
  brandLockup: { x: 56, y: 70, scale: 1.18 },
  titleRelief: { highlightDx: -2, highlightDy: -2, highlightBlur: 1.4, highlightOpacity: 0.78, dx: 4, dy: 5, blur: 6, opacity: 0.22 },
  audienceTitleRelief: { highlightDx: -2, highlightDy: -2, highlightBlur: 1.2, highlightOpacity: 0.72, dx: 3, dy: 4, blur: 5, opacity: 0.20 },
  subTextRelief: { highlightDx: -1.5, highlightDy: -1.5, highlightBlur: 1, highlightOpacity: 0.70, dx: 2.5, dy: 3.5, blur: 2.5, opacity: 0.24 },
  durationGroup: { height: 96, radius: 27 },
  featureIcon: { diameter: 100, strokeWidth: 2 },
  featureModule: { panelSafeLeft: 1292, iconX: 1515, textX: 1600, startY: 220, rowGap: 236, dividerX1: 1580, dividerX2: 1840 },
  compare: {
    panel: { x: 150, y: 250, width: 1620, height: 500, radius: 34, fillOpacity: 0.82, edgeWidth: 2 },
    pill: { width: 360, height: 84, radius: 26, y: 282, leftX: 535, rightX: 1385, iconSize: 50, iconStroke: 2.2, gap: 14, nameSize: 44, nameSpacing: 4 },
    rows: { centers: [435, 560, 685], leftCenterX: 535, iconCenterX: 960, rightCenterX: 1385, valueSize: 41, valueSpacing: 2, iconSize: 62, iconStroke: 3.4, iconGap: 6 },
    footnote: { centerY: 820, size: 36, spacing: 10, ruleWidth: 96, ruleOffset: 22 },
    otherInk: '#5A4736',
  },
  close: {
    watermark: { x: 500, y: 155, size: 760, opacity: 0.085 },
    slogan: { x: 960, y: 430, size: 128, weight: 540, letterSpacing: 5.2 },
    promises: { y: 548, height: 108, gap: 28, padding: 42, dotSize: 14, labelSize: 42, labelWeight: 520, labelSpacing: 3 },
    dock: { x: 210, y: 748, width: 1500, height: 156, radius: 78, opacity: 0.82, gap: 48, numberSize: 58, textSize: 42, textWeight: 520, textSpacing: 5 },
  },
};

function referenceAlignment(project) {
  return project.artDirection?.referenceV2?.referenceAlignment || FALLBACK_ALIGNMENT;
}

export function escapeXml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function svgText({ x, y, value, size = 32, fill, weight = 400, family = BODY_FONT, anchor = 'start', letterSpacing = 0, opacity = 1, filter = '', className = '' }) {
  const lines = String(value || '').split(/\n/);
  const lineHeight = Math.round(size * 1.33);
  const filterAttr = filter ? ` filter="url(#${filter})"` : '';
  return `<text class="${className}" x="${x}" y="${y}" fill="${fill}" font-family="${family}" font-size="${size}px" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${letterSpacing}px" opacity="${opacity}"${filterAttr}>${lines.map((line, index) => `<tspan x="${x}" dy="${index ? lineHeight : 0}">${escapeXml(line)}</tspan>`).join('')}</text>`;
}

function roundedRect(x, y, width, height, radius, fill, stroke = 'none', strokeWidth = 0, extra = '') {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" ${extra}/>`;
}

function logoImage(project, theme, x, y, size, reverse = false, opacity = 1) {
  const ring = reverse ? theme.cream : theme.gold;
  const mark = reverse ? theme.cream : theme.coffee;
  const scale = size / 2048;
  return `<g data-logo-asset="heyi-logo-primary-b1.svg" transform="translate(${x} ${y}) scale(${scale})" opacity="${opacity}"><path d="${LOGO_RING_PATH}" fill="none" stroke="${ring}" stroke-width="34" stroke-linecap="butt"/><g transform="${LOGO_MARK_TRANSFORM}"><path d="${LOGO_MARK_PATH}" fill="${mark}" fill-rule="evenodd" shape-rendering="geometricPrecision"/></g></g>`;
}

function lockup(project, theme, x, y, reverse = false, scale = 1) {
  const ink = reverse ? theme.cream : theme.coffee;
  return `<g data-brand-lockup="b1.1-g">${logoImage(project, theme, x, y - 20 * scale, 62 * scale, reverse, 1)}${svgText({ x: x + 82 * scale, y: y + 22 * scale, value: project.brand.name, size: 27 * scale, fill: ink, weight: 500, family: TITLE_FONT, letterSpacing: 2.5 * scale })}</g>`;
}

function cardCount(project) {
  return Math.max(1, Math.min(4, (project.cards || []).length));
}

function topAtmosphere(project) {
  return project.artDirection?.referenceV2?.topAtmosphere || {
    id: 'panorama-atmosphere-v1',
    coordinateSpace: 'series-master',
    foliage: { crossesSeams: true, firstBranch: { startX: 1220, endX: 2580, y: -54, opacity: 0.088 } },
    watermarkFlow: {
      cover: { x: -56, y: 168, size: 600, reverse: true, opacity: 0.17 },
      coverToAudience: { x: 1640, y: 132, size: 760, reverse: false, opacity: 0.052 },
    },
    lightFlow: { coverToAudience: { cx: 1780, cy: 256, rx: 620, ry: 470, opacity: 0.19 } },
    coffeeFade: { coverToAudience: { x: 1450, width: 980, opacity: 0.075 } },
  };
}

function seriesBackgroundSpec(project) {
  return project.artDirection?.referenceV2?.seriesBackground || {
    id: 'four-card-flow-v1',
    coordinateSpace: 'series-master',
    safeBoundaryY: 800,
    cardRoles: [
      { index: 0, role: 'cover', background: 'left-heavy-right-light', content: 'editable' },
      { index: 1, role: 'audience', background: 'left-light-right-heavy', content: 'editable' },
      { index: 2, role: 'transition', background: 'coffee-mass-entry-and-release', content: 'background-only' },
      { index: 3, role: 'close', background: 'cream-rest', content: 'background-only' },
    ],
  };
}

function renderSeriesSlots(project, count) {
  const slots = ['cover', 'audience', 'staging-3', 'staging-4'];
  const spec = seriesBackgroundSpec(project);
  return Array.from({ length: count }, (_, index) => {
    const role = spec.cardRoles?.[index] || { role: slots[index] || `staging-${index + 1}`, background: 'series-continuation', content: 'background-only' };
    const transition = index === 2 ? 'audience-to-transition' : index === 3 ? 'transition-to-close' : 'none';
    return `<g data-series-slot="${slots[index] || `staging-${index + 1}`}" data-background-role="${escapeXml(role.role)}" data-background-profile="${escapeXml(role.background)}" data-content-policy="${escapeXml(role.content)}" data-transition="${transition}" transform="translate(${index * W} 0)"/>`;
  }).join('');
}

function renderSeriesLogoWatermarkFlow(project, theme, count, { hideCover = false } = {}) {
  const atmosphere = topAtmosphere(project);
  const totalW = count * W;
  // 封面左侧一旦放进项目道具，那枚大 Logo 水印会压在道具底下，必须让位。
  // 只让 cover 这一枚；跨接缝残影（coverToAudience 起）继续保证连续性。
  const watermarkItems = Object.entries(atmosphere.watermarkFlow || {})
    .filter(([key, item]) => item && item.x < totalW && !(hideCover && key === 'cover'))
    .map(([, item], index) => `<g data-top-continuity="watermark-flow" data-watermark-flow-index="${index}">${logoImage(project, theme, item.x, item.y, item.size, item.reverse, item.opacity)}</g>`)
    .join('');
  return `<g data-material-layer="series-logo-watermark-flow" data-continuity-scope="panorama" data-atmosphere-id="${escapeXml(atmosphere.id)}" pointer-events="none">${watermarkItems}</g>`;
}

function icon(type, x, y, stroke) {
  const common = `fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"`;
  if (type === 'body') return `<g transform="translate(${x} ${y})" ${common}><path d="M40 8 C27 18 22 30 23 44 C24 58 30 70 40 82 C50 70 56 58 57 44 C58 30 53 18 40 8 Z"/><path d="M40 18 V72"/><circle cx="40" cy="28" r="2.5" fill="${stroke}" stroke="none"/><circle cx="40" cy="40" r="2.5" fill="${stroke}" stroke="none"/><circle cx="40" cy="52" r="2.5" fill="${stroke}" stroke="none"/><circle cx="40" cy="64" r="2.5" fill="${stroke}" stroke="none"/></g>`;
  if (type === 'adjust') return `<g transform="translate(${x} ${y})" ${common}><path d="M17 10 V78 M40 10 V78 M63 10 V78"/><circle cx="17" cy="32" r="6" fill="${stroke}" stroke="none"/><circle cx="40" cy="55" r="6" fill="${stroke}" stroke="none"/><circle cx="63" cy="39" r="6" fill="${stroke}" stroke="none"/></g>`;
  return `<g transform="translate(${x} ${y})" ${common}><circle cx="40" cy="22" r="11"/><path d="M22 72 C24 52 31 43 40 43 C49 43 56 52 58 72"/><path d="M14 78 C22 86 31 90 40 90 C49 90 58 86 66 78"/><path d="M24 78 C29 70 34 66 40 66 C46 66 51 70 56 78"/></g>`;
}

function renderDurationOptions(card, theme, project, shiftX = 0) {
  const options = (card.data.durationOptions || []).slice(0, 3);
  const alignment = referenceAlignment(project);
  const controlHeight = alignment.durationGroup.height || 82;
  const controlRadius = alignment.durationGroup.radius || 27;
  const outerY = 612;
  if (options.length === 1) {
    const singleW = 292;
    const singleX = 1840 - singleW + shiftX;
    return `<g data-component="single-duration-label">${roundedRect(singleX, outerY, singleW, controlHeight, controlRadius, theme.cream, theme.gold, 2, 'fill-opacity="0.76"')}${svgText({ x: singleX + singleW / 2, y: outerY + controlHeight * 0.66, value: options[0].label, size: 36, fill: theme.coffee, weight: 600, family: TITLE_FONT, anchor: 'middle', letterSpacing: 1 })}</g>`;
  }
  const outerW = options.length === 1 ? 292 : options.length === 2 ? 560 : 760;
  const outerX = 1840 - outerW + shiftX;
  const innerGap = 8;
  const innerX = outerX + 10;
  const innerY = outerY + 10;
  const innerH = controlHeight - 20;
  const innerW = outerW - 20;
  const optionW = (innerW - innerGap * Math.max(0, options.length - 1)) / options.length;
  const controls = options.map((item, index) => {
    const selected = Boolean(item.featured);
    const x = innerX + index * (optionW + innerGap);
    return `<g data-duration-option="${index}">${roundedRect(x, innerY, optionW, innerH, 22, selected ? theme.coffee : theme.cream, selected ? theme.coffee : theme.gold, selected ? 0 : 2)}${svgText({ x: x + optionW / 2, y: innerY + innerH * 0.66, value: item.label, size: 36, fill: selected ? theme.cream : theme.coffee, weight: 600, family: TITLE_FONT, anchor: 'middle', letterSpacing: 1 })}</g>`;
  }).join('');
  return `<g data-component="joined-duration-control" filter="url(#controlShadow)">${roundedRect(outerX, outerY, outerW, controlHeight, controlRadius, theme.cream, theme.gold, 2)}${roundedRect(outerX + 5, outerY + 5, outerW - 10, controlHeight - 10, controlRadius - 4, 'none', theme.cream, 2)}${controls}</g>`;
}

function divider(theme, x1, x2, y) {
  const center = (x1 + x2) / 2;
  return `<g data-component="cover-divider"><line x1="${x1}" y1="${y}" x2="${center - 34}" y2="${y}" stroke="${theme.gold}" stroke-opacity="0.82" stroke-width="2.5"/><path d="M${center - 12} ${y} l 12 -12 l 12 12 l -12 12 Z" fill="${theme.gold}" fill-opacity="0.98"/><line x1="${center + 34}" y1="${y}" x2="${x2}" y2="${y}" stroke="${theme.gold}" stroke-opacity="0.82" stroke-width="2.5"/></g>`;
}

function audienceDivider(theme, x1, x2, y) {
  const center = (x1 + x2) / 2;
  return `<g data-component="audience-copy-divider"><line x1="${x1}" y1="${y}" x2="${center - 30}" y2="${y}" stroke="${theme.gold}" stroke-opacity="0.90" stroke-width="3"/><path d="M${center - 10} ${y} l 10 -10 l 10 10 l -10 10 Z" fill="${theme.gold}" fill-opacity="1"/><line x1="${center + 30}" y1="${y}" x2="${x2}" y2="${y}" stroke="${theme.gold}" stroke-opacity="0.90" stroke-width="3"/></g>`;
}

function renderCover(project, card, theme) {
  const alignment = referenceAlignment(project);
  const coverAlignment = alignment.cover || FALLBACK_ALIGNMENT.cover;
  const brandAlignment = alignment.brandLockup || FALLBACK_ALIGNMENT.brandLockup;
  const shiftX = Number(coverAlignment.contentShiftX || 0);
  const contentX = coverAlignment.titleX + shiftX;
  const detailBulletX = contentX + Number(coverAlignment.detailBulletOffset || 240);
  const durationShiftX = shiftX + Number(coverAlignment.durationOffsetX || 0);
  const title = isLayerVisible(card, 'projectTitle') ? `<g data-component="cover-title-block">${svgText({ x: contentX, y: coverAlignment.titleY, value: card.data.projectName, size: coverAlignment.titleSize, fill: theme.coffee, weight: coverAlignment.titleWeight, family: TITLE_FONT, letterSpacing: coverAlignment.titleLetterSpacing, filter: 'titleRelief' })}${divider(theme, contentX, 1830 + shiftX, coverAlignment.dividerY)}</g>` : '';
  const description = isLayerVisible(card, 'projectDescription') ? `<g data-component="cover-info-row">${svgText({ x: contentX, y: coverAlignment.detailY, value: card.data.description, size: coverAlignment.detailSize, fill: theme.midCoffee, weight: coverAlignment.detailWeight, family: TITLE_FONT, letterSpacing: coverAlignment.detailLetterSpacing, filter: 'subTextRelief' })}<circle cx="${detailBulletX}" cy="668" r="7" fill="${theme.gold}" fill-opacity="0.9"/></g>` : '';
  const durations = isLayerVisible(card, 'durations') ? renderDurationOptions(card, theme, project, durationShiftX) : '';
  const brand = isLayerVisible(card, 'brand') ? lockup(project, theme, brandAlignment.x, brandAlignment.y, true, brandAlignment.scale) : '';
  return `<g data-layout="painted-material-v3-cover" data-content-shift-x="${shiftX}">${brand}${title}${description}${durations}</g>`;
}

function renderAudience(project, card, theme) {
  const alignment = referenceAlignment(project);
  const audienceAlignment = alignment.audience || FALLBACK_ALIGNMENT.audience;
  const brandAlignment = alignment.brandLockup || FALLBACK_ALIGNMENT.brandLockup;
  const audienceTitleRelief = alignment.audienceTitleRelief || FALLBACK_ALIGNMENT.audienceTitleRelief;
  const featureAlignment = alignment.featureModule || FALLBACK_ALIGNMENT.featureModule;
  const featureIcon = alignment.featureIcon || FALLBACK_ALIGNMENT.featureIcon;
  const iconRadius = (featureIcon.diameter || 100) / 2;
  const lead = isLayerVisible(card, 'audienceLead') ? svgText({ x: audienceAlignment.contentX, y: audienceAlignment.leadY, value: card.data.lead, size: audienceAlignment.leadSize, fill: theme.coffee, weight: audienceAlignment.leadWeight, family: TITLE_FONT, letterSpacing: audienceAlignment.leadLetterSpacing, filter: 'subTextRelief' }) : '';
  const main = isLayerVisible(card, 'audienceMain') ? svgText({ x: audienceAlignment.contentX, y: audienceAlignment.mainY, value: card.data.main, size: audienceAlignment.mainSize, fill: theme.coffee, weight: audienceAlignment.mainWeight, family: TITLE_FONT, letterSpacing: audienceAlignment.mainLetterSpacing, filter: 'audienceTitleRelief' }) : '';
  const copyDivider = isLayerVisible(card, 'audienceMain') && isLayerVisible(card, 'scenarios') ? audienceDivider(theme, audienceAlignment.contentX, audienceAlignment.contentX + audienceAlignment.dividerWidth, audienceAlignment.dividerY) : '';
  const scenarios = isLayerVisible(card, 'scenarios') ? `<g data-component="audience-scenarios">${svgText({ x: audienceAlignment.contentX + 4, y: audienceAlignment.scenarioY, value: (card.data.scenarios || []).join(' · '), size: audienceAlignment.scenarioSize, fill: theme.midCoffee, weight: 520, family: BODY_FONT, letterSpacing: audienceAlignment.scenarioLetterSpacing })}</g>` : '';
  const features = isLayerVisible(card, 'features') ? (card.data.features || []).slice(0, 3).map((feature, index) => {
    const y = featureAlignment.startY + index * featureAlignment.rowGap;
    const line = index < 2 ? `<g data-component="feature-divider"><line x1="${featureAlignment.dividerX1}" y1="${y + 150}" x2="${featureAlignment.dividerX2}" y2="${y + 150}" stroke="${theme.gold}" stroke-width="2.2" stroke-opacity="0.72"/><path d="M${(featureAlignment.dividerX1 + featureAlignment.dividerX2) / 2 - 7} ${y + 150} l 7 -7 l 7 7 l -7 7 Z" fill="${theme.gold}" fill-opacity="0.88"/></g>` : '';
    return `<g data-feature-index="${index}" data-component="feature-module"><g data-component="feature-icon-circle"><circle cx="${featureAlignment.iconX}" cy="${y + 40}" r="${iconRadius}" fill="none" stroke="${theme.cream}" stroke-width="${featureIcon.strokeWidth || 2}" opacity="0.92"/>${icon(feature.icon, featureAlignment.iconX - 40, y - 4, theme.cream)}</g>${svgText({ x: featureAlignment.textX, y: y + 56, value: feature.label, size: audienceAlignment.featureTextSize, fill: theme.cream, weight: audienceAlignment.featureWeight, family: TITLE_FONT, letterSpacing: audienceAlignment.featureLetterSpacing })}${line}</g>`;
  }).join('') : '';
  const brand = isLayerVisible(card, 'brand') ? lockup(project, theme, brandAlignment.x, brandAlignment.y, false, brandAlignment.scale) : '';
  return `<g data-layout="painted-material-v3-audience">${brand}<g data-component="audience-copy-composition">${lead}${main}${copyDivider}${scenarios}</g><g data-component="feature-module">${features}</g></g>`;
}

// 各卡位深咖色域的边界（卡片局部坐标）。
// 数据源：scripts/generate-panorama-material-v1.py 的 cover_edge / audience_edge /
// staging_edge（全局坐标减去卡位偏移）。改色域曲线时必须同步这几张表，
// 否则前景取色会判断错背景。
// 色域绑定的是物理卡位而不是卡片类型：cover 和 audience 的前景色是硬编码的，
// 只有占位版式才查这里，所以表里列全部四个卡位、由索引直接取。
const COFFEE_EDGES = [
  { // 卡位 0：深咖在左，x < edge
    side: 'left',
    edge: [
      [451, 0], [518, 45], [561, 90], [592, 135], [614, 180],
      [632, 225], [646, 270], [657, 315], [667, 360], [676, 405],
      [686, 450], [697, 495], [707, 540], [713, 585], [715, 630],
      [712, 675], [703, 720], [688, 765], [667, 810], [538, 855],
      [406, 900], [269, 945], [131, 990], [0, 1035], [0, 1079],
    ],
  },
  { // 卡位 1：深咖在右，x > edge
    side: 'right',
    edge: [
      [1492, 0], [1435, 45], [1396, 90], [1369, 135], [1350, 180],
      [1336, 225], [1325, 270], [1318, 315], [1314, 360], [1315, 405],
      [1321, 450], [1330, 495], [1338, 540], [1343, 585], [1341, 630],
      [1333, 675], [1320, 720], [1306, 765], [1295, 810], [1291, 855],
      [1293, 900], [1302, 945], [1319, 990], [1345, 1035], [1386, 1079],
    ],
  },
  { // 卡位 2：深咖在左，x < edge
    side: 'left',
    edge: [
      [856, 0], [858, 45], [852, 90], [837, 135], [813, 180],
      [780, 225], [740, 270], [704, 315], [678, 360], [660, 405],
      [649, 450], [643, 495], [639, 540], [634, 585], [627, 630],
      [616, 675], [599, 720], [576, 765], [545, 810], [502, 855],
      [441, 900], [349, 945], [269, 990], [189, 1035], [109, 1079],
    ],
  },
  { side: 'none', edge: null }, // 卡位 3：整张暖奶油，无深咖
];

function coffeeEdgeX(slotIndex, y) {
  const slot = COFFEE_EDGES[slotIndex];
  if (!slot || !slot.edge) return null;
  const edge = slot.edge;
  if (y <= edge[0][1]) return edge[0][0];
  if (y >= edge[edge.length - 1][1]) return edge[edge.length - 1][0];
  for (let index = 0; index < edge.length - 1; index += 1) {
    const [x0, y0] = edge[index];
    const [x1, y1] = edge[index + 1];
    if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
  }
  return null;
}

function isOverCoffee(slotIndex, x, y) {
  const slot = COFFEE_EDGES[slotIndex];
  const edgeX = coffeeEdgeX(slotIndex, y);
  if (!slot || edgeX == null) return false;
  return slot.side === 'left' ? x < edgeX : x > edgeX;
}

// 图三「项目对比」卡的图标。24×24 视图，按 24 基准设计。
// 中间行图标按行型取，项目名图标按 data.*Icon 取。
const COMPARE_ICONS = {
  duration: '<circle cx="12" cy="12" r="8.6"/><path d="M12 6.6V12l3.9 2.6"/>',
  scope: '<path d="M4 9V5h4"/><path d="M16 5h4v4"/><path d="M20 15v4h-4"/><path d="M8 19H4v-4"/><circle cx="12" cy="12" r="2.4"/>',
  audience: '<circle cx="12" cy="7.8" r="3.6"/><path d="M5.6 19.9c0-4.5 2.8-6.9 6.4-6.9s6.4 2.4 6.4 6.9"/>',
  aftercare: '<path d="M15 5.2A8.2 8.2 0 1 0 15 18.8"/><path d="M12 12h8.4"/>',
  songjin: '<path d="M5.2 4.6c3 3.7 3 11.1 0 14.8"/><path d="M12 3.8c3 3.9 3 12.5 0 16.4"/><path d="M18.8 4.6c3 3.7 3 11.1 0 14.8"/><path d="M3 12h18"/>',
  zhuanxiang: '<circle cx="12" cy="12" r="7.6" stroke-dasharray="2.4 2.6"/><circle cx="12" cy="12" r="3.4"/><circle cx="12" cy="12" r="1.3"/>',
};

const COMPARE_ROW_ORDER = ['duration', 'scope', 'audience', 'aftercare'];

function compareIconPath(kind, x, y, size, stroke, strokeWidth) {
  const d = COMPARE_ICONS[kind] || COMPARE_ICONS.duration;
  const scale = size / 24;
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${stroke}" stroke-width="${strokeWidth / scale}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
}

/**
 * 图三「项目对比」卡。
 *
 * 关键约束（来自卡三对比图规范 V1.0）：
 * - 面板是半透明的（默认 0.80），叠在深咖材质上，所以面板内的文字色不能只用 coffee；
 *   右栏用 compare.otherInk（比 coffee 浅一档），透明度改动必须重算这个值。
 * - 两块内容完全等权：同尺寸胶囊、同字号、同行数，不做"推荐哪边"的表达。
 * - 行数恒为 3，由 normalizeProject 保证；布局坐标写死在 compare.rows.centers。
 */
// 玻璃背板：把同一张 7680 全景母版按当前卡偏移平移、裁进面板范围，再做高斯模糊。
// 偏移必须是 -cardIndex*1920：单卡视图的 viewBox 已经按卡裁切，不补偏移会拿到邻卡材质。
function glassBackdrop(project, cardIndex, rect, radius, ids) {
  const layers = project.material?.panoramaLayers || [];
  if (!layers.length) return '';
  const offsetX = -cardIndex * W;
  return `<defs><clipPath id="${ids.clip}"><rect x="${rect.x}" y="${rect.y}" width="${rect.width}" height="${rect.height}" rx="${radius}"/></clipPath></defs><g clip-path="url(#${ids.clip})" data-glass-backdrop="${ids.clip}"><g filter="url(#${ids.blur})">${layers.map((href) => `<image href="${escapeXml(href)}" x="${offsetX}" y="0" width="${W * 4}" height="${H}" preserveAspectRatio="none"/>`).join('')}</g></g>`;
}

function renderCompare(project, card, theme, cardIndex = 0) {
  const alignment = referenceAlignment(project);
  const cfg = alignment.compare || FALLBACK_ALIGNMENT.compare;
  const data = card.data || {};
  const rowsCfg = cfg.rows;
  const pillCfg = cfg.pill;
  const panel = cfg.panel;
  const ink = cfg.otherInk;

  const rows = (data.rows || []).slice(0, 3);

  // 面板：半透明暖奶油，外加一圈渐变描边模拟玻璃受光边。
  // 投影与渐变描边都是卡三规范第二节/第四节的要求：上缘与左缘受光更明显，向右下柔和投影。
  const glass = glassBackdrop(project, cardIndex, panel, panel.radius, { clip: 'compareGlassClip', blur: 'compareGlassBlur' });
  const panelRect = `<rect x="${panel.x}" y="${panel.y}" width="${panel.width}" height="${panel.height}" rx="${panel.radius}" fill="url(#compareGlassFill)" filter="url(#comparePanelShadow)"/>`;
  const panelEdge = panel.edgeWidth
    ? `<rect x="${panel.x}" y="${panel.y}" width="${panel.width}" height="${panel.height}" rx="${panel.radius}" fill="none" stroke="url(#comparePanelEdge)" stroke-width="${panel.edgeWidth}"/>`
    : '';

  // 项目名胶囊：当前项深咖填充+奶油字，对比项奶油底+金描边（沿用图一时间控件语言）
  const pill = (centerX, name, iconId, active) => {
    const x = centerX - pillCfg.width / 2;
    const y = pillCfg.y;
    const fill = active ? theme.coffee : theme.cream;
    const stroke = active ? theme.coffee : theme.gold;
    const textInk = active ? theme.cream : theme.coffee;
    const iconInk = active ? theme.cream : theme.coffee;
    const iconY = y + (pillCfg.height - pillCfg.iconSize) / 2;
    // 内容整体居中：图标 + 间距 + 文字宽度（中文按 1em 估，含字距）
    const nameWidth = String(name).length * (pillCfg.nameSize + pillCfg.nameSpacing);
    const contentWidth = pillCfg.iconSize + pillCfg.gap + nameWidth;
    const iconX = x + (pillCfg.width - contentWidth) / 2;
    const textX = iconX + pillCfg.iconSize + pillCfg.gap;
    return `<g data-compare-pill="${active ? 'current' : 'other'}">
      <rect x="${x}" y="${y}" width="${pillCfg.width}" height="${pillCfg.height}" rx="${pillCfg.radius}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
      ${compareIconPath(iconId, iconX, iconY, pillCfg.iconSize, iconInk, pillCfg.iconStroke)}
      ${svgText({ x: textX, y: y + pillCfg.height / 2 + pillCfg.nameSize * 0.36, value: name, size: pillCfg.nameSize, fill: textInk, weight: 600, family: TITLE_FONT, letterSpacing: pillCfg.nameSpacing })}
    </g>`;
  };

  const names = isLayerVisible(card, 'compareNames')
    ? pill(rowsCfg.leftCenterX, data.currentName || '松筋推拿', data.currentIcon || 'songjin', true)
      + pill(rowsCfg.rightCenterX, data.otherName || '专项特调', data.otherIcon || 'zhuanxiang', false)
    : '';

  // 三行：中间纵轴图标按行型取，上下用渐隐短竖线连成一条轴。
  // 这条轴本身就是面板的分隔——不需要再画竖线。
  const rowMarkup = isLayerVisible(card, 'compareRows') ? rows.map((row, index) => {
    const cy = rowsCfg.centers[index] ?? rowsCfg.centers[rowsCfg.centers.length - 1];
    const kind = COMPARE_ROW_ORDER.includes(row.kind) ? row.kind : COMPARE_ROW_ORDER[index] || 'duration';
    const iconX = rowsCfg.iconCenterX - rowsCfg.iconSize / 2;
    const iconY = cy - rowsCfg.iconSize / 2;
    // 连接线按卡三规范做“渐隐”：靠近图标一端实、远离图标一端透明。
    // 用 1px 宽 rect 承载渐变；<line> 的包围盒宽度为 0，objectBoundingBox 渐变会失效。
    const axisTopY = cy - rowsCfg.iconSize / 2 - rowsCfg.iconGap - 14;
    const axisBottomY = cy + rowsCfg.iconSize / 2 + rowsCfg.iconGap;
    const axisTop = index > 0
      ? `<rect x="${rowsCfg.iconCenterX - 0.5}" y="${axisTopY}" width="1" height="14" fill="url(#compareAxisFadeUp)"/>`
      : '';
    const axisBottom = index < rows.length - 1
      ? `<rect x="${rowsCfg.iconCenterX - 0.5}" y="${axisBottomY}" width="1" height="14" fill="url(#compareAxisFadeDown)"/>`
      : '';
    const baseline = cy + rowsCfg.valueSize * 0.36;
    return `<g data-compare-row="${kind}">
      ${axisTop}${axisBottom}
      ${compareIconPath(kind, iconX, iconY, rowsCfg.iconSize, theme.midCoffee, rowsCfg.iconStroke)}
      ${svgText({ x: rowsCfg.leftCenterX, y: baseline, value: row.current, size: rowsCfg.valueSize, fill: theme.coffee, weight: 600, family: TITLE_FONT, anchor: 'middle', letterSpacing: rowsCfg.valueSpacing })}
      ${svgText({ x: rowsCfg.rightCenterX, y: baseline, value: row.other, size: rowsCfg.valueSize, fill: ink, weight: 500, family: TITLE_FONT, anchor: 'middle', letterSpacing: rowsCfg.valueSpacing })}
    </g>`;
  }).join('') : '';

  // 底部收束句：面板外的独立字段，必须落在纸带上沿之上
  const foot = isLayerVisible(card, 'compareFootnote') && data.footnote
    ? `<g data-compare-footnote="true">
        <line x1="${rowsCfg.iconCenterX - cfg.footnote.ruleWidth / 2}" y1="${cfg.footnote.centerY - cfg.footnote.ruleOffset - 14}" x2="${rowsCfg.iconCenterX + cfg.footnote.ruleWidth / 2}" y2="${cfg.footnote.centerY - cfg.footnote.ruleOffset - 14}" stroke="${theme.gold}" stroke-opacity="0.72" stroke-width="1.4"/>
        ${svgText({ x: rowsCfg.iconCenterX, y: cfg.footnote.centerY + cfg.footnote.size * 0.36, value: data.footnote, size: cfg.footnote.size, fill: theme.coffee, weight: 600, family: TITLE_FONT, anchor: 'middle', letterSpacing: cfg.footnote.spacing })}
      </g>`
    : '';

  const brandAlignment = alignment.brandLockup || FALLBACK_ALIGNMENT.brandLockup;
  return `<g data-layout="painted-material-v3-compare">${lockup(project, theme, brandAlignment.x, brandAlignment.y, true, brandAlignment.scale)}${glass}${panelRect}${panelEdge}${names}${rowMarkup}${foot}</g>`;
}


function renderClose(project, card, theme, cardIndex) {
  const alignment = referenceAlignment(project);
  const cfg = alignment.close || FALLBACK_ALIGNMENT.close;
  const data = card.data || {};
  const promises = (data.promises || []).slice(0, 2);
  const watermark = isLayerVisible(card, 'closeWatermark')
    ? logoImage(project, theme, cfg.watermark.x, cfg.watermark.y, cfg.watermark.size, false, cfg.watermark.opacity)
    : '';
  const slogan = isLayerVisible(card, 'closeSlogan')
    ? svgText({ x: cfg.slogan.x, y: cfg.slogan.y, value: data.slogan ?? '手法好，松得了', size: cfg.slogan.size, fill: theme.coffee, weight: cfg.slogan.weight, family: TITLE_FONT, anchor: 'middle', letterSpacing: cfg.slogan.letterSpacing })
    : '';
  const promiseMarkup = isLayerVisible(card, 'closePromises')
    ? promises.map((item, index) => {
      const width = 360;
      const gap = cfg.promises.gap;
      const totalWidth = promises.length * width + Math.max(0, promises.length - 1) * gap;
      const startX = (W - totalWidth) / 2;
      const x = startX + index * (width + gap);
      return `<g data-close-promise="${index + 1}">${roundedRect(x, cfg.promises.y, width, cfg.promises.height, 36, theme.coffee, theme.gold, 2.5, 'filter="url(#closePillShadow)"')}${roundedRect(x + cfg.promises.padding, cfg.promises.y + (cfg.promises.height - cfg.promises.dotSize) / 2, cfg.promises.dotSize, cfg.promises.dotSize, cfg.promises.dotSize / 2, theme.gold)}${svgText({ x: x + cfg.promises.padding + cfg.promises.dotSize + 24, y: cfg.promises.y + cfg.promises.height / 2 + cfg.promises.labelSize * 0.36, value: item.label, size: cfg.promises.labelSize, fill: theme.cream, weight: cfg.promises.labelWeight, family: TITLE_FONT, letterSpacing: cfg.promises.labelSpacing })}</g>`;
    }).join('')
    : '';
  // Dock 三步：每组（序号圆 + 文字）在自己的格子里居中，箭头取相邻两组之间的真实中点。
  // 旧实现把文字从格子左边开始排（textX = col + 46），箭头却画在格子边界，
  // 结果每组内容偏左、箭头紧贴文字末尾，右侧留出大片空白。
  const dockLabels = ['提前预约', '到店体验', '给出反馈'];
  const dockCy = cfg.dock.y + cfg.dock.height / 2;
  const dockSlotW = cfg.dock.width / dockLabels.length;
  const dockGap = cfg.dock.numberSize / 2 + 18;
  const dockGroups = dockLabels.map((label, index) => {
    const slotLeft = cfg.dock.x + dockSlotW * index;
    const textWidth = label.length * (cfg.dock.textSize + cfg.dock.textSpacing);
    const contentW = cfg.dock.numberSize + dockGap + textWidth;
    const contentLeft = slotLeft + (dockSlotW - contentW) / 2;
    const circleCx = contentLeft + cfg.dock.numberSize / 2;
    const textX = contentLeft + cfg.dock.numberSize + dockGap;
    return {
      textX,
      // 字宽估算里含最后一个字之后的字间距，视觉右边界要扣掉，否则箭头会被推右。
      textRight: textX + textWidth - cfg.dock.textSpacing,
      circleLeft: circleCx - cfg.dock.numberSize / 2,
      markup: `<g data-close-step="${index + 1}"><circle cx="${circleCx}" cy="${dockCy}" r="${cfg.dock.numberSize / 2}" fill="${theme.coffee}" stroke="${theme.gold}" stroke-width="2.4"/><text x="${circleCx}" y="${dockCy + 10}" fill="${theme.cream}" font-family="${TITLE_FONT}" font-size="30px" text-anchor="middle">${index + 1}</text>${svgText({ x: textX, y: dockCy + cfg.dock.textSize * 0.36, value: label, size: cfg.dock.textSize, fill: theme.coffee, weight: cfg.dock.textWeight, family: TITLE_FONT, letterSpacing: cfg.dock.textSpacing })}</g>`,
    };
  });
  const dockArrows = dockGroups.slice(0, -1).map((group, index) => {
    // 取「本组文字视觉右边界」到「下一组圆圈左边界」的中点。
    const arrowX = (group.textRight + dockGroups[index + 1].circleLeft) / 2;
    return `<text data-close-arrow="${index + 1}" x="${arrowX.toFixed(1)}" y="${dockCy + 12}" fill="${theme.midCoffee}" font-family="${TITLE_FONT}" font-size="34px" text-anchor="middle" opacity="0.75">→</text>`;
  }).join('');
  const dockGlass = isLayerVisible(card, 'closeDock')
    ? glassBackdrop(project, cardIndex, { x: cfg.dock.x, y: cfg.dock.y, width: cfg.dock.width, height: cfg.dock.height }, cfg.dock.radius, { clip: 'closeDockGlassClip', blur: 'closeDockBlur' })
    : '';
  const dock = isLayerVisible(card, 'closeDock')
    ? `<g data-close-dock="booking">${dockGlass}<rect x="${cfg.dock.x}" y="${cfg.dock.y}" width="${cfg.dock.width}" height="${cfg.dock.height}" rx="${cfg.dock.radius}" fill="url(#closeDockGlassFill)" filter="url(#closeDockShadow)"/><rect x="${cfg.dock.x}" y="${cfg.dock.y}" width="${cfg.dock.width}" height="${cfg.dock.height}" rx="${cfg.dock.radius}" fill="none" stroke="#fffaf0" stroke-opacity="0.78" stroke-width="2"/>${dockGroups.map((group) => group.markup).join('')}${dockArrows}</g>`
    : '';
  const brandAlignment = alignment.brandLockup || FALLBACK_ALIGNMENT.brandLockup;
  return `<g data-layout="painted-material-v3-close" data-close-variant="slogan-promises-dock">${lockup(project, theme, brandAlignment.x, brandAlignment.y, false, brandAlignment.scale)}${watermark}${slogan}${promiseMarkup}${dock}</g>`;
}

function renderPlaceholder(project, card, theme, cardIndex = 0) {
  const title = card.data.projectName ?? card.data.title ?? card.title;
  const body = card.data.intro ?? card.data.note ?? card.data.leftText ?? '该版式已预留，可继续编辑内容。';
  // 占位版式必须按所在背景取色。旧实现把标题和左上 Logo 一律画成深咖，
  // 而图三左上是一整块深咖楔形（色域从 y=0 的 856px 收窄到 y=1020 的 216px），
  // 深咖画深咖 = 标题和 Logo 全部不可见。
  const titleOverCoffee = isOverCoffee(cardIndex, 180, 380 - 27);
  const bodyOverCoffee = isOverCoffee(cardIndex, 184, 495 - 12);
  const lockupOverCoffee = isOverCoffee(cardIndex, 120, 100);
  // titleRelief 的受光边是按“深字浅底”调的，反白时方向相反，直接关掉更干净。
  const relief = titleOverCoffee ? '' : 'titleRelief';
  const brandAlignment = referenceAlignment(project).brandLockup || FALLBACK_ALIGNMENT.brandLockup;
  return `<g data-layout="painted-material-v3-placeholder" data-ink-role="${titleOverCoffee ? 'reverse' : 'normal'}">${lockup(project, theme, brandAlignment.x, brandAlignment.y, lockupOverCoffee, brandAlignment.scale)}${svgText({ x: 180, y: 380, value: title, size: 78, fill: titleOverCoffee ? theme.cream : theme.coffee, weight: 600, family: TITLE_FONT, letterSpacing: 6, filter: relief })}${svgText({ x: 184, y: 495, value: body, size: 34, fill: bodyOverCoffee ? theme.cream : theme.midCoffee, weight: 400, family: BODY_FONT, letterSpacing: 1.5 })}</g>`;
}

function renderPaintedMaterialMaster(project, count) {
  const layers = project.material?.panoramaLayers || [];
  const totalMasterWidth = W * 4;
  const layerMetadata = [
    ['series-paper-base', 'paper-flow'],
    ['series-coffee-masses', 'coffee-flow'],
    ['series-bottom-atmosphere', 'paper-ribbon-master'],
    ['series-top-atmosphere', 'foliage-flow'],
  ];
  const calibration = project.material?.masterId === 'reference-v4-painted' ? ' data-reference-calibration="panorama-reference-v4.png"' : '';
  return `<g data-material-master="${escapeXml(project.material?.masterId || 'reference-v3-coffee-paper')}" data-ribbon-profile="${escapeXml(project.material?.ribbonProfile || 'paper-sculpted-flow')}" data-material-source="painted-raster-panorama" data-continuity-scope="panorama"${calibration}>${layers.map((href, index) => {
    const [layer, continuity] = layerMetadata[index] || ['series-panorama-layer', 'master-flow'];
    return `<image data-material-layer="${layer}" data-top-continuity="${continuity}" href="${escapeXml(href)}" x="0" y="0" width="${totalMasterWidth}" height="${H}" preserveAspectRatio="none"/>`;
  }).join('')}</g>`;
}

function renderCardContent(project, card, theme, cardIndex = 0) {
  if (card.type === 'cover') return renderCover(project, card, theme);
  if (card.type === 'audience') return renderAudience(project, card, theme);
  if (card.type === 'compare') return renderCompare(project, card, theme, cardIndex);
  if (card.type === 'close') return renderClose(project, card, theme, cardIndex);
  return renderPlaceholder(project, card, theme, cardIndex);
}

function defs(project, theme) {
  const alignment = referenceAlignment(project);
  const titleRelief = alignment.titleRelief || FALLBACK_ALIGNMENT.titleRelief;
  const audienceTitleRelief = alignment.audienceTitleRelief || FALLBACK_ALIGNMENT.audienceTitleRelief;
  const subTextRelief = alignment.subTextRelief || FALLBACK_ALIGNMENT.subTextRelief;
  return `<defs>
    <filter id="closePillShadow" x="-20%" y="-25%" width="140%" height="160%"><feDropShadow dx="5" dy="7" stdDeviation="7" flood-color="${theme.coffee}" flood-opacity="0.15"/></filter>
    <filter id="comparePanelShadow" x="-8%" y="-8%" width="118%" height="126%"><feDropShadow dx="6" dy="10" stdDeviation="16" flood-color="${theme.coffee}" flood-opacity="0.20"/></filter>
    <linearGradient id="comparePanelEdge" x1="0" y1="0" x2="0.55" y2="1"><stop offset="0" stop-color="${theme.gold}" stop-opacity="0.62"/><stop offset="0.5" stop-color="${theme.gold}" stop-opacity="0.34"/><stop offset="1" stop-color="${theme.gold}" stop-opacity="0.14"/></linearGradient>
    <linearGradient id="compareAxisFadeUp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme.gold}" stop-opacity="0"/><stop offset="1" stop-color="${theme.gold}" stop-opacity="0.36"/></linearGradient>
    <linearGradient id="compareAxisFadeDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${theme.gold}" stop-opacity="0.36"/><stop offset="1" stop-color="${theme.gold}" stop-opacity="0"/></linearGradient>
    <filter id="compareGlassBlur" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
    <linearGradient id="compareGlassFill" x1="0" y1="0" x2="0.22" y2="1"><stop offset="0" stop-color="${theme.cream}" stop-opacity="0.93"/><stop offset="0.52" stop-color="${theme.cream}" stop-opacity="0.84"/><stop offset="1" stop-color="${theme.cream}" stop-opacity="0.75"/></linearGradient>
    <filter id="closeDockBlur" x="-5%" y="-30%" width="110%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
    <linearGradient id="closeDockGlassFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCF6" stop-opacity="0.92"/><stop offset="0.55" stop-color="${theme.cream}" stop-opacity="0.85"/><stop offset="1" stop-color="${theme.cream}" stop-opacity="0.77"/></linearGradient>
    <filter id="closeDockShadow" x="-15%" y="-25%" width="130%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="19" flood-color="${theme.coffee}" flood-opacity="0.24"/></filter>
    <filter id="decorContactShadow" x="-40%" y="-160%" width="180%" height="420%"><feGaussianBlur stdDeviation="9"/></filter>
    <filter id="controlShadow" x="-20%" y="-25%" width="140%" height="150%"><feDropShadow dx="4" dy="6" stdDeviation="5" flood-color="${theme.coffee}" flood-opacity="0.16"/></filter>
    <filter id="titleRelief" x="-15%" y="-20%" width="140%" height="160%"><feDropShadow dx="${titleRelief.highlightDx}" dy="${titleRelief.highlightDy}" stdDeviation="${titleRelief.highlightBlur}" flood-color="#fff9ef" flood-opacity="${titleRelief.highlightOpacity}"/><feDropShadow dx="${titleRelief.dx}" dy="${titleRelief.dy}" stdDeviation="${titleRelief.blur}" flood-color="#2f1d12" flood-opacity="${titleRelief.opacity}"/></filter>
    <filter id="audienceTitleRelief" x="-15%" y="-20%" width="140%" height="160%"><feDropShadow dx="${audienceTitleRelief.highlightDx}" dy="${audienceTitleRelief.highlightDy}" stdDeviation="${audienceTitleRelief.highlightBlur}" flood-color="#fff9ef" flood-opacity="${audienceTitleRelief.highlightOpacity}"/><feDropShadow dx="${audienceTitleRelief.dx}" dy="${audienceTitleRelief.dy}" stdDeviation="${audienceTitleRelief.blur}" flood-color="#2f1d12" flood-opacity="${audienceTitleRelief.opacity}"/></filter>
    <filter id="subTextRelief" x="-20%" y="-25%" width="145%" height="170%"><feDropShadow dx="${subTextRelief.highlightDx}" dy="${subTextRelief.highlightDy}" stdDeviation="${subTextRelief.highlightBlur}" flood-color="#fff9ef" flood-opacity="${subTextRelief.highlightOpacity}"/><feDropShadow dx="${subTextRelief.dx}" dy="${subTextRelief.dy}" stdDeviation="${subTextRelief.blur}" flood-color="#2f1d12" flood-opacity="${subTextRelief.opacity}"/></filter>
  </defs>`;
}

function buildScene(project, { countOverride = null, includeContent = true } = {}) {
  const cards = project.cards || [];
  const count = Math.max(1, Math.min(4, Number(countOverride) || cardCount(project)));
  const totalW = count * W;
  const theme = project.theme;
  const renderableCards = cards.slice(0, count);
  const cardGroups = includeContent ? renderableCards.map((card, index) => {
    const content = card.visible === false ? '' : `${renderDecor(project, card)}${renderCardContent(project, card, theme, index)}`;
    return `<g id="card-${escapeXml(card.id)}" transform="translate(${index * W} 0)">${content}</g>`;
  }).join('') : '';
  const backgroundVisible = includeContent ? renderableCards.some((card) => isLayerVisible(card, 'texture')) : true;
  const material = backgroundVisible ? renderPaintedMaterialMaster(project, count) : '';
  const logoWatermarkFlow = backgroundVisible ? renderSeriesLogoWatermarkFlow(project, theme, count, { hideCover: hasDecor(project, 'cover') }) : '';
  return { cards: renderableCards, count, totalW, theme, content: `${defs(project, theme)}<rect width="${totalW}" height="${H}" fill="${theme.cream}"/>${renderSeriesSlots(project, count)}${material}${logoWatermarkFlow}${cardGroups}` };
}

function rootSvg({ width, viewBox, description, scene, cropIndex = null, decorationProfileId = 'paper-glow', backgroundPreview = false, backgroundArchitectureId = 'four-card-flow-v1', safeBoundaryY = 800 }) {
  const crop = cropIndex == null ? '' : ` data-crop-index="${cropIndex}"`;
  const preview = backgroundPreview ? ' data-series-background-preview="true"' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="${viewBox}" style="display:block" role="img" aria-labelledby="svgTitle svgDesc" data-art-direction="painted-material-v3" data-decoration-profile="${escapeXml(decorationProfileId)}" data-background-architecture="${escapeXml(backgroundArchitectureId)}" data-content-safe-boundary-y="${safeBoundaryY}"${preview}${crop}><title id="svgTitle">和一盲人推拿团购项目头图</title><desc id="svgDesc">${escapeXml(description)}</desc>${scene}</svg>`;
}

export function renderProject(project) {
  const scene = buildScene(project);
  const architecture = seriesBackgroundSpec(project);
  return rootSvg({ width: scene.totalW, viewBox: `0 0 ${scene.totalW} ${H}`, description: scene.cards.map((card) => card.title).join('，'), scene: scene.content, decorationProfileId: project.artDirection.id, backgroundArchitectureId: architecture.id, safeBoundaryY: architecture.safeBoundaryY });
}

export function sliceCard(project, index) {
  const scene = buildScene(project);
  const safeIndex = Math.max(0, Math.min(scene.count - 1, Number(index) || 0));
  const card = scene.cards[safeIndex] || scene.cards[0];
  const architecture = seriesBackgroundSpec(project);
  return rootSvg({ width: W, viewBox: `${safeIndex * W} 0 ${W} ${H}`, description: card?.title || '团购项目头图', scene: scene.content, cropIndex: safeIndex, decorationProfileId: project.artDirection.id, backgroundArchitectureId: architecture.id, safeBoundaryY: architecture.safeBoundaryY });
}

export function renderSeriesBackground(project, count = 4) {
  const scene = buildScene(project, { countOverride: count, includeContent: false });
  const architecture = seriesBackgroundSpec(project);
  return rootSvg({ width: scene.totalW, viewBox: `0 0 ${scene.totalW} ${H}`, description: '和一团购头图四卡背景连续预览', scene: scene.content, decorationProfileId: project.artDirection.id, backgroundPreview: true, backgroundArchitectureId: architecture.id, safeBoundaryY: architecture.safeBoundaryY });
}

export function getSeamDiagnostics(project) {
  const count = cardCount(project);
  const atmosphere = topAtmosphere(project);
  const seams = Array.from({ length: Math.max(0, count - 1) }, (_, index) => ({
    between: [index + 1, index + 2],
    x: (index + 1) * W,
    mode: 'painted-raster-master',
    deltaY: 0,
    deltaSlope: 0,
    colorOrder: [project.theme.cream, project.theme.gold, project.theme.midCoffee],
  }));
  const topAtmosphereSeams = Array.from({ length: Math.max(0, count - 1) }, (_, index) => ({
    between: [index + 1, index + 2],
    x: (index + 1) * W,
    mode: 'series-master-overlay',
    coordinateSpace: atmosphere.coordinateSpace,
    foliageCrosses: Boolean(atmosphere.foliage?.crossesSeams),
    deltaPhase: 0,
    deltaLight: 0,
  }));
  const upperMassSeams = Array.from({ length: Math.max(0, count - 1) }, (_, index) => {
    const between = [index + 1, index + 2];
    if (index === 1) return { between, role: 'audience-to-staging', fillAtBoundary: 'coffee', deltaContour: 0, profile: 'painted-material-v3' };
    if (index === 2) return { between, role: 'staging-to-close', fillAtBoundary: 'cream', deltaContour: 0, profile: 'painted-material-v3' };
    return { between, role: 'cover-to-audience', fillAtBoundary: 'cream', deltaContour: 0, profile: 'painted-material-v3' };
  });
  const valid = project.artDirection?.id === 'painted-material-v3'
    && project.material?.masterId === 'reference-v4-painted'
    && Array.isArray(project.material?.cardAssets)
    && project.material.cardAssets.length === 4
    && seams.every((seam) => seam.deltaY === 0 && seam.deltaSlope === 0)
    && topAtmosphereSeams.every((seam) => seam.coordinateSpace === 'series-master' && seam.foliageCrosses && seam.deltaPhase === 0 && seam.deltaLight === 0)
    && upperMassSeams.every((seam) => seam.deltaContour === 0);
  return { valid, seams, topAtmosphereSeams, upperMassSeams };
}

const BANNED_MEDICAL_TERMS = ['治疗', '治愈', '根治', '一次见效', '包好', '专科', '康复中心', '正骨馆', '专家', '名师', '祖传', '药到病除', '疗效'];
const BANNED_DISEASE_TERMS = ['颈椎病', '腰椎间盘突出', '肩周炎', '腰肌劳损', '坐骨神经痛', '腱鞘炎', '关节炎'];
const BANNED_EVALUATION_TERMS = ['更值', '更划算', '性价比'];

function collectProjectText(value, output = []) {
  if (typeof value === 'string') {
    const text = value.trim();
    if (text) output.push(text);
    return output;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectProjectText(item, output));
    return output;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => collectProjectText(item, output));
  }
  return output;
}

export function getDiagnostics(project) {
  const errors = [];
  const warnings = [];
  project.cards.forEach((card, index) => {
    if (card.type === 'cover' && !String(card.data.projectName || '').trim()) errors.push(`第 ${index + 1} 张缺少项目名称`);
    if (card.type === 'audience' && !String(card.data.main || '').trim()) errors.push(`第 ${index + 1} 张缺少主表达`);
    if (String(card.data.projectName || card.data.main || '').length > 22) warnings.push(`第 ${index + 1} 张标题可能需要缩短`);
    if (card.type === 'cover' && (card.data.durationOptions || []).length > 3) warnings.push(`第 ${index + 1} 张时间选项最多显示 3 个`);
    const texts = collectProjectText(card.data);
    const found = new Set();
    texts.forEach((text) => {
      BANNED_MEDICAL_TERMS.forEach((term) => {
        if (text.includes(term) && !found.has(term)) {
          found.add(term);
          errors.push(`第 ${index + 1} 张出现禁用词「${term}」`);
        }
      });
      BANNED_DISEASE_TERMS.forEach((term) => {
        if (text.includes(term) && !found.has(term)) {
          found.add(term);
          errors.push(`第 ${index + 1} 张出现疾病名称「${term}」`);
        }
      });
      BANNED_EVALUATION_TERMS.forEach((term) => {
        if (text.includes(term) && !found.has(term)) {
          found.add(term);
          warnings.push(`第 ${index + 1} 张出现评价性措辞「${term}」`);
        }
      });
    });
    if (card.type === 'audience') {
      (card.data.features || []).forEach((feature, featureIndex) => {
        const label = String(feature?.label || '').trim();
        if (label && (label.length < 2 || label.length > 6)) {
          warnings.push(`第 ${index + 1} 张特点 ${featureIndex + 1}「${label}」为 ${label.length} 字，建议 2–6 字`);
        }
      });
    }
  });
  const seams = getSeamDiagnostics(project);
  if (!seams.valid) errors.push('连续波带母版参数异常，请恢复品牌母版。');
  return { errors, warnings, seams };
}
