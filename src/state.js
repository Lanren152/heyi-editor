import { normalizeDecor } from './decor.js';

export const CARD_TYPES = [
  { id: 'cover', label: '项目封面' },
  { id: 'audience', label: '适合人群与特点' },
  { id: 'compare', label: '项目对比' },
  { id: 'close', label: '门店承诺' },
];

// 图三「项目对比」卡：三个已知行型 + 可扩展。
// 行型决定中间分隔图标，文字由项目内容提供。图标路径集中在 svg.js 的 COMPARE_ICONS。
export const COMPARE_ROW_KINDS = [
  { id: 'duration', label: '时长' },
  { id: 'scope', label: '范围' },
  { id: 'audience', label: '适合' },
  { id: 'aftercare', label: '后续' },
];

export const DEFAULT_THEME = {
  coffee: '#533E2E',
  cream: '#EBD8C3',
  gold: '#C1A58A',
  midCoffee: '#6F5540',
};

const PANORAMA_BASE_LAYERS = Object.freeze([
  'assets/material-v3/panorama-base-paper-v1.png',
  'assets/material-v3/panorama-coffee-masses-v1.png',
]);

const PANORAMA_TOP_LAYER = 'assets/material-v3/panorama-top-atmosphere-v1.png';

export const RIBBON_MASTERS = Object.freeze([
  Object.freeze({
    id: 'formal-a-paper-light',
    label: '纸雕光带（正式 A）',
    description: '正式连续母版：保留纸雕厚度，减少平行层数，只留一条窄暖光边。',
    asset: 'assets/material-v3/panorama-bottom-ribbon-formal-a-v1.png',
    preview: 'assets/material-v3/ribbon-preview-formal-a-v1.png',
  }),
  Object.freeze({
    id: 'paper-sculpted-flow',
    label: '纸雕流光',
    description: '三层纸雕折面与暖光相接，厚度和起伏最接近当前参考图。',
    asset: 'assets/material-v3/panorama-bottom-ribbon-flow-v1.png',
    preview: 'assets/material-v3/ribbon-preview-flow-v1.png',
  }),
  Object.freeze({
    id: 'silk-layered-rhythm',
    label: '绸带叠韵',
    description: '弧线更舒展，层间阴影更深，适合信息较少的项目页面。',
    asset: 'assets/material-v3/panorama-bottom-ribbon-silk-v1.png',
    preview: 'assets/material-v3/ribbon-preview-silk-v1.png',
  }),
  Object.freeze({
    id: 'gold-paper-tide',
    label: '金笺轻浪',
    description: '米金高光更清楚，整体更轻，适合图二到图三的过渡。',
    asset: 'assets/material-v3/panorama-bottom-ribbon-gold-v1.png',
    preview: 'assets/material-v3/ribbon-preview-gold-v1.png',
  }),
  Object.freeze({
    id: 'coffee-amber-tide',
    label: '沉香潮汐',
    description: '深咖底影、琥珀折面与暖白高光交错，视觉重量最强。',
    asset: 'assets/material-v3/panorama-bottom-ribbon-amber-v1.png',
    preview: 'assets/material-v3/ribbon-preview-amber-v1.png',
  }),
]);

export function getRibbonMaster(profileId) {
  return RIBBON_MASTERS.find((item) => item.id === profileId) || RIBBON_MASTERS[0];
}

export function panoramaLayersForRibbon(profileId) {
  return [...PANORAMA_BASE_LAYERS, getRibbonMaster(profileId).asset, PANORAMA_TOP_LAYER];
}


export const DEFAULT_ART_DIRECTION = {
  id: 'painted-material-v3',
  label: '品牌母版 V3｜绘制材质四卡母版',
  locked: ['logo', 'fontRoles', 'materialMaster', 'palette', 'safeMargins'],
  cover: 'left-heavy-right-light',
  audience: 'left-light-right-heavy',
  referenceV2: {
    referenceAlignment: {
      cover: {
        titleX: 880,
        contentShiftX: -86,
        detailBulletOffset: 240,
        durationOffsetX: -62,
        titleY: 470,
        titleSize: 136,
        titleWeight: 520,
        titleLetterSpacing: 7,
        dividerY: 540,
        detailY: 676,
        detailSize: 48,
        detailWeight: 460,
        detailLetterSpacing: 3,
      },
      audience: {
        contentX: 230,
        leadY: 392,
        mainY: 560,
        dividerY: 650,
        scenarioY: 740,
        leadSize: 62,
        mainSize: 128,
        scenarioSize: 34,
        leadWeight: 420,
        mainWeight: 540,
        leadLetterSpacing: 2,
        mainLetterSpacing: 5.2,
        scenarioLetterSpacing: 1.4,
        dividerWidth: 820,
        featureTextSize: 46,
        featureWeight: 500,
        featureLetterSpacing: 2.2,
      },
      brandLockup: { x: 56, y: 70, scale: 1.18 },
      // 浮雕分三档，按字级配偏移：固定像素偏移用在 48px 和 136px 上观感差别很大。
      // highlight* 是压印上缘的受光边（光从左上打来），位移必须够大才看得见——
      // 早期 highlightDx/Dy 只有 -1px、blur 0.8px，被字形吃掉等于没有亮边。
      titleRelief: { highlightDx: -2, highlightDy: -2, highlightBlur: 1.4, highlightOpacity: 0.85, dx: 5, dy: 7, blur: 5, opacity: 0.32 },
      audienceTitleRelief: { highlightDx: -2, highlightDy: -2, highlightBlur: 1.2, highlightOpacity: 0.78, dx: 4, dy: 6, blur: 4, opacity: 0.28 },
      subTextRelief: { highlightDx: -1.5, highlightDy: -1.5, highlightBlur: 1, highlightOpacity: 0.70, dx: 2.5, dy: 3.5, blur: 2.5, opacity: 0.24 },
      durationGroup: { height: 96, radius: 27 },
      // 图三「项目对比」卡的全部版式坐标。固定版式，不做自适应——
      // 行数恒为 3（normalizeProject 会补齐），所以这里可以写死三行中心。
      // 详细规范见 05_团购图片系统/卡三对比图规范.md。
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
      // diameter/strokeWidth 原为死参数，现已被 src/svg.js 实际消费；
      // 数值同步到既有的真实几何（圆 r=50、描边 2），接线不改变任何像素。
      featureIcon: { diameter: 100, strokeWidth: 2 },
      // panelSafeLeft 取 panorama-coffee-masses-v1.png 在卡二的实际最窄左边界（1292）。
      // 该资产已按 panorama-reference-v4.png 重绘，边界从旧的 1346–1398 放宽到 1292–1491。
      // textX=1600 让中文特点文字有 320px 可用宽度：
      // 4 字 193px、6 字 289px，6 字进安全区（画布 1920）。
      featureModule: { panelSafeLeft: 1292, iconX: 1515, textX: 1600, startY: 220, rowGap: 236, dividerX1: 1580, dividerX2: 1840 },
    },
    topAtmosphere: {
      id: 'panorama-atmosphere-v1',
      coordinateSpace: 'series-master',
      foliage: {
        crossesSeams: true,
        firstBranch: { startX: 1220, endX: 2580, y: -54, opacity: 0.018 },
        secondBranch: { startX: 3420, endX: 4740, y: -42, opacity: 0.014 },
        thirdBranch: { startX: 5320, endX: 6760, y: -62, opacity: 0.011 },
      },
      watermarkFlow: {
        cover: { x: -56, y: 168, size: 600, reverse: true, opacity: 0.17 },
        coverToAudience: { x: 1640, y: 132, size: 760, reverse: false, opacity: 0.052 },
        audienceToStaging: { x: 3520, y: 150, size: 720, reverse: false, opacity: 0.038 },
        stagingToClose: { x: 5400, y: 155, size: 760, reverse: false, opacity: 0.06 },
      },
      lightFlow: {
        coverToAudience: { cx: 1780, cy: 256, rx: 620, ry: 470, opacity: 0.19 },
        audienceToStaging: { cx: 3670, cy: 244, rx: 520, ry: 430, opacity: 0.13 },
        stagingToClose: { cx: 5580, cy: 258, rx: 500, ry: 420, opacity: 0.11 },
      },
      coffeeFade: {
        coverToAudience: { x: 1450, width: 980, opacity: 0.075 },
        audienceToStaging: { x: 3300, width: 820, opacity: 0.052 },
      },
    },
    seriesBackground: {
      id: 'four-card-flow-v1',
      coordinateSpace: 'series-master',
      safeBoundaryY: 800,
      locked: true,
      cardRoles: [
        { index: 0, role: 'cover', background: 'left-heavy-right-light', content: 'editable' },
        { index: 1, role: 'audience', background: 'left-light-right-heavy', content: 'editable' },
        { index: 2, role: 'transition', background: 'coffee-mass-entry-and-release', content: 'background-only' },
        { index: 3, role: 'close', background: 'cream-rest', content: 'background-only' },
      ],
    },
  },
};

const DEFAULT_COMPARE_ROWS = [
  { kind: 'duration', current: '60 / 90 分钟', other: '45–50 分钟' },
  { kind: 'scope', current: '整体放松', other: '重点部位' },
  { kind: 'audience', current: '想完整放松一次', other: '某个部位反复紧绷' },
];

export function createDefaultCompareRows() {
  return DEFAULT_COMPARE_ROWS.map((row) => ({ ...row }));
}

const DEFAULT_CARDS = [
  {
    id: 'cover-01',
    type: 'cover',
    title: '项目封面',
    visible: true,
    data: {
      projectName: '古法松筋推拿',
      description: '全身放松',
      durationOptions: [
        { label: '60分钟', featured: true },
        { label: '90分钟', featured: false },
      ],
    },
    hiddenLayers: [],
  },
  {
    id: 'audience-01',
    type: 'audience',
    title: '适合人群与特点',
    visible: true,
    data: {
      lead: '给久坐、开车、劳累后',
      main: '总觉得发紧的你',
      scenarios: ['久坐办公', '开车通勤', '带娃劳累', '体力工作'],
      features: [
        { icon: 'relax', label: '整体放松' },
        { icon: 'body', label: '全身舒缓' },
        { icon: 'adjust', label: '力度可调' },
      ],
    },
    hiddenLayers: [],
  },
  {
    id: 'compare-03',
    type: 'compare',
    title: '项目对比',
    visible: true,
    data: {
      currentName: '古法松筋推拿',
      currentIcon: 'songjin',
      otherName: '专项部位特调',
      otherIcon: 'zhuanxiang',
      rows: createDefaultCompareRows(),
      footnote: '自由消费，按需选择',
    },
    hiddenLayers: [],
  },
  {
    id: 'close-04',
    type: 'close',
    title: '门店承诺',
    visible: true,
    data: {
      title: '门店承诺',
      slogan: '手法好，松得了',
      promises: [
        { icon: 'price', label: '价格透明', detail: '项目与价格提前说明' },
        { icon: 'clean', label: '环境干净', detail: '布草与空间保持整洁' },
      ],
      bookingDock: ['提前预约', '到店体验', '给出反馈'],
    },
    hiddenLayers: [],
  },
];

export function createDefaultCard(type, index = 0) {
  const id = `${type}-${Date.now()}-${index}`;
  const base = {
    id,
    type,
    title: CARD_TYPES.find((item) => item.id === type)?.label || '新卡片',
    visible: true,
    data: {},
    hiddenLayers: [],
  };
  if (type === 'cover') {
    base.data = {
      projectName: '项目名称',
      description: '核心体验',
      durationOptions: [{ label: '60分钟', featured: false }],
    };
  } else if (type === 'audience') {
    base.data = {
      lead: '给适合这项服务的',
      main: '日常状态与需求',
      scenarios: ['生活场景一', '生活场景二', '生活场景三'],
      features: [
        { icon: 'relax', label: '特点一' },
        { icon: 'body', label: '特点二' },
        { icon: 'adjust', label: '特点三' },
      ],
    };
  } else if (type === 'compare') {
    base.data = {
      currentName: '古法松筋推拿',
      currentIcon: 'songjin',
      otherName: '专项部位特调',
      otherIcon: 'zhuanxiang',
      rows: createDefaultCompareRows(),
      footnote: '自由消费，按需选择',
    };
  } else if (type === 'process') {
    base.data = {
      projectName: '项目介绍与流程',
      intro: '用简短文字说明项目的服务方式和体验重点。',
      steps: ['沟通状态', '确认需求', '开始服务', '结束反馈'],
    };
  } else if (type === 'comparison') {
    base.data = {
      title: '选择适合你的服务',
      leftName: '放松型推拿',
      leftText: '适合日常疲劳后的整体放松。',
      rightName: '专项部位特调',
      rightText: '适合有明确重点部位需求的人群。',
    };
  } else if (type === 'visit') {
    base.data = {
      title: '到店前先了解',
      steps: ['提前预约', '到店沟通', '确认项目', '开始服务'],
      note: '力度可沟通，具体安排根据当天体感调整。',
    };
  } else if (type === 'close') {
    base.data = {
      title: '门店承诺',
      slogan: '手法好，松得了',
      promises: [
        { icon: 'price', label: '价格透明', detail: '项目与价格提前说明' },
        { icon: 'clean', label: '环境干净', detail: '布草与空间保持整洁' },
      ],
      bookingDock: ['提前预约', '到店体验', '给出反馈'],
    };
  }
  return base;
}

export function createDefaultProject() {
  return {
    version: '3.6.0',
    artDirection: structuredClone(DEFAULT_ART_DIRECTION),
    brand: {
      name: '和一盲人推拿',
      logo: 'assets/logo/heyi-logo-primary-b1.png',
      logoReverse: 'assets/logo/heyi-logo-primary-b1-reverse.png',
    },
    canvas: {
      cardWidth: 1920,
      cardHeight: 1080,
      cardCount: 4,
    },
    theme: structuredClone(DEFAULT_THEME),
    decor: {},
    material: {
      master: 'assets/material-v3/material-master-v3.json',
      masterId: 'reference-v4-painted',
      ribbonProfile: 'formal-a-paper-light',
      cardAssets: [
        'assets/material-v3/card-01-1920x1080-v3.5.png',
        'assets/material-v3/card-02-1920x1080-v3.5.png',
        'assets/material-v3/card-03-1920x1080-v3.5.png',
        'assets/material-v3/card-04-1920x1080-v3.5.png',
      ],
      panoramaLayers: panoramaLayersForRibbon('formal-a-paper-light'),
      source: 'painted-raster-panorama',
    },
    cards: structuredClone(DEFAULT_CARDS),
    activeCardId: 'cover-01',
  };
}

function ensureArray(value, fallback) {
  return Array.isArray(value) ? value : fallback;
}

export function createBlankProject(projectId = `custom-${Date.now()}`, projectTitle = '新项目') {
  const project = createDefaultProject();
  project.projectId = projectId;
  project.projectTitle = projectTitle;
  project.cards = [
    createBlankCard('cover', 0),
    createBlankCard('audience', 1),
    createBlankCard('compare', 2),
    createBlankCard('close', 3),
  ];
  project.activeCardId = project.cards[0].id;
  return project;
}

function createBlankCard(type, index) {
  const card = createDefaultCard(type, index);
  if (type === 'cover') card.data = { projectName: '', description: '', durationOptions: [{ label: '', featured: false }] };
  if (type === 'audience') card.data = { lead: '', main: '', scenarios: ['', '', ''], features: [{ icon: 'relax', label: '' }, { icon: 'body', label: '' }, { icon: 'adjust', label: '' }] };
  if (type === 'compare') card.data = { currentName: '', currentIcon: 'songjin', otherName: '', otherIcon: 'zhuanxiang', rows: [{ kind: 'duration', current: '', other: '' }, { kind: 'scope', current: '', other: '' }, { kind: 'audience', current: '', other: '' }], footnote: '' };
  if (type === 'close') card.data = { title: '', slogan: '', promises: [{ icon: 'price', label: '', detail: '' }, { icon: 'clean', label: '', detail: '' }], bookingDock: ['提前预约', '到店体验', '给出反馈'] };
  return card;
}

export function normalizeProject(input) {
  const base = createDefaultProject();
  const source = input && typeof input === 'object' ? input : {};
  const sourceVersion = String(source.version || '3.4.0');
  if (!['3.4.0', '3.5.0', '3.6.0'].includes(sourceVersion)) {
    throw new Error(`不支持的项目版本：${sourceVersion}。请使用 V3.4–V3.6 项目。`);
  }
  const sourceReferenceV2 = source.artDirection?.referenceV2 || {};
  const sourceAlignment = sourceReferenceV2.referenceAlignment || {};
  const baseReferenceV2 = base.artDirection.referenceV2;
  const project = {
    ...base,
    ...source,
    version: '3.6.0',
    brand: { ...base.brand, ...(source.brand || {}) },
    canvas: { ...base.canvas, ...(source.canvas || {}) },
    theme: { ...base.theme, ...(source.theme || {}) },
    decor: normalizeDecor(source.decor),
    material: {
      ...base.material,
      ...(source.material || {}),
      panoramaLayers: Array.isArray(source.material?.panoramaLayers)
        ? [...source.material.panoramaLayers]
        : [...base.material.panoramaLayers],
      cardAssets: Array.isArray(source.material?.cardAssets)
        ? [...source.material.cardAssets]
        : [...base.material.cardAssets],
    },
    artDirection: {
      ...base.artDirection,
      ...(source.artDirection || {}),
      referenceV2: {
        ...baseReferenceV2,
        ...sourceReferenceV2,
        referenceAlignment: {
          ...baseReferenceV2.referenceAlignment,
          ...sourceAlignment,
          cover: { ...baseReferenceV2.referenceAlignment.cover, ...(sourceAlignment.cover || {}) },
          audience: { ...baseReferenceV2.referenceAlignment.audience, ...(sourceAlignment.audience || {}) },
          brandLockup: { ...baseReferenceV2.referenceAlignment.brandLockup, ...(sourceAlignment.brandLockup || {}) },
          titleRelief: { ...baseReferenceV2.referenceAlignment.titleRelief, ...(sourceAlignment.titleRelief || {}) },
          audienceTitleRelief: { ...baseReferenceV2.referenceAlignment.audienceTitleRelief, ...(sourceAlignment.audienceTitleRelief || {}) },
          subTextRelief: { ...baseReferenceV2.referenceAlignment.subTextRelief, ...(sourceAlignment.subTextRelief || {}) },
          durationGroup: { ...baseReferenceV2.referenceAlignment.durationGroup, ...(sourceAlignment.durationGroup || {}) },
          compare: { ...baseReferenceV2.referenceAlignment.compare, ...(sourceAlignment.compare || {}) },
          close: { ...baseReferenceV2.referenceAlignment.close, ...(sourceAlignment.close || {}) },
          featureIcon: { ...baseReferenceV2.referenceAlignment.featureIcon, ...(sourceAlignment.featureIcon || {}) },
          featureModule: { ...baseReferenceV2.referenceAlignment.featureModule, ...(sourceAlignment.featureModule || {}) },
        },
        topAtmosphere: structuredClone(baseReferenceV2.topAtmosphere),
        seriesBackground: structuredClone(baseReferenceV2.seriesBackground),
      },
    },
  };
  const sourceCards = ensureArray(source.cards, base.cards).slice(0, 4);
  project.cards = sourceCards
    .map((card, index) => {
      const fallback = createDefaultCard(card?.type || 'cover', index);
      return {
        ...fallback,
        ...card,
        data: { ...fallback.data, ...(card?.data || {}) },
        hiddenLayers: ensureArray(card?.hiddenLayers, []),
      };
    });
  const fixedTypes = CARD_TYPES.map((item) => item.id);
  if (project.cards.length >= 3 && project.cards.every((card) => fixedTypes.includes(card.type))) {
    const sourceHasClose = project.cards.some((card) => card.type === 'close');
    const ordered = fixedTypes.map((type, index) => project.cards.find((card) => card.type === type) || createDefaultCard(type, index));
    const targetCount = sourceHasClose ? 4 : project.cards.length;
    project.cards = ordered.slice(0, targetCount);
  }
  if (!project.cards.length) project.cards = base.cards;
  project.cards.forEach((card) => {
    if (card.type === 'cover') {
      const durationOptions = ensureArray(card.data.durationOptions, [{ label: '60分钟', featured: false }])
        .slice(0, 3)
        .map((item) => ({
          label: String(item?.label ?? '60分钟'),
          featured: Boolean(item?.featured ?? item?.selected),
        }));
      if (!durationOptions.length) durationOptions.push({ label: '60分钟', featured: false });
      if (durationOptions.length === 1) {
        durationOptions[0].featured = false;
      } else {
        if (!durationOptions.some((item) => item.featured)) durationOptions[0].featured = true;
        let foundFeatured = false;
        durationOptions.forEach((item) => {
          if (item.featured && foundFeatured) item.featured = false;
          if (item.featured) foundFeatured = true;
        });
      }
      card.data.durationOptions = durationOptions;
    }
    if (card.type === 'audience') {
      card.data.scenarios = ensureArray(card.data.scenarios, []).slice(0, 4).map((item) => String(item || ''));
      card.data.features = ensureArray(card.data.features, []).slice(0, 3).map((item, index) => ({ icon: ['relax', 'body', 'adjust'][index] || 'relax', label: String(item?.label ?? `特点${index + 1}`) }));
    }
    if (card.type === 'compare') {
      // 行数固定：规范只定义了 3 行版（4 行版模板未启用）。
      // 超出或不足都用默认行补齐，保证渲染函数拿到的行数恒定。
      const rows = ensureArray(card.data.rows, []).slice(0, 3).map((row, index) => {
        const fallback = DEFAULT_COMPARE_ROWS[index] || DEFAULT_COMPARE_ROWS[0];
        const kind = COMPARE_ROW_KINDS.some((item) => item.id === row?.kind) ? row.kind : fallback.kind;
        return {
          kind,
          current: String(row?.current ?? fallback.current),
          other: String(row?.other ?? fallback.other),
        };
      });
      while (rows.length < 3) rows.push({ ...DEFAULT_COMPARE_ROWS[rows.length] });
      card.data.rows = rows;
      card.data.currentName = String(card.data.currentName ?? '松筋推拿');
      card.data.otherName = String(card.data.otherName ?? '专项特调');
      card.data.currentIcon = String(card.data.currentIcon ?? 'songjin');
      card.data.otherIcon = String(card.data.otherIcon ?? 'zhuanxiang');
      card.data.footnote = String(card.data.footnote ?? '自由消费，按需选择');
    }
    if (card.type === 'process' || card.type === 'visit') card.data.steps = ensureArray(card.data.steps, []).slice(0, 5).map((item) => String(item || ''));
    if (card.type === 'close') {
      card.data.slogan = String(card.data.slogan ?? '手法好，松得了');
      const defaults = createDefaultCard('close').data.promises;
      card.data.promises = ensureArray(card.data.promises, defaults).slice(0, 2).map((item, index) => ({
        icon: String(item?.icon ?? defaults[index].icon),
        label: String(item?.label ?? defaults[index].label),
        detail: String(item?.detail ?? defaults[index].detail),
      }));
      while (card.data.promises.length < 2) card.data.promises.push({ ...defaults[card.data.promises.length] });
    }
  });
  project.canvas.cardCount = project.cards.length;
  project.theme = structuredClone(base.theme);
  project.artDirection.id = 'painted-material-v3';
  project.material.master = base.material.master;
  project.material.masterId = base.material.masterId;
  project.material.cardAssets = [...base.material.cardAssets];
  const ribbonMaster = getRibbonMaster(project.material.ribbonProfile);
  project.material.ribbonProfile = ribbonMaster.id;
  project.material.panoramaLayers = panoramaLayersForRibbon(ribbonMaster.id);
  project.material.source = base.material.source;

  if (!project.cards.some((card) => card.id === project.activeCardId)) {
    project.activeCardId = project.cards[0].id;
  }
  return project;
}

export function getCard(project, cardId = project.activeCardId) {
  return project.cards.find((card) => card.id === cardId) || project.cards[0];
}

export function updatePath(project, path, value) {
  const keys = path.split('.');
  let cursor = project;
  keys.slice(0, -1).forEach((key) => {
    if (!cursor[key] || typeof cursor[key] !== 'object') cursor[key] = {};
    cursor = cursor[key];
  });
  cursor[keys[keys.length - 1]] = value;
  return project;
}

export function serializeProject(project) {
  return JSON.stringify(project, null, 2);
}
