const COMMON_LAYERS = [
  { id: 'background', label: '背景与色域', type: 'background', locked: true },
  { id: 'texture', label: '纸张肌理', type: 'material', locked: true },
  { id: 'wave', label: '连续底部波浪', type: 'global', locked: true },
  { id: 'brand', label: 'Logo 与店名', type: 'brand', locked: true },
];

const CARD_LAYERS = {
  cover: [
    { id: 'projectTitle', label: '项目名称', type: 'text' },
    { id: 'projectDescription', label: '核心体验', type: 'text' },
    { id: 'durations', label: '时间选项', type: 'controls' },
    { id: 'decor', label: '项目道具', type: 'image' },
  ],
  audience: [
    { id: 'audienceLead', label: '情境铺垫', type: 'text' },
    { id: 'audienceMain', label: '主表达', type: 'text' },
    { id: 'scenarios', label: '生活场景', type: 'text' },
    { id: 'features', label: '核心特点', type: 'features' },
    { id: 'decor', label: '项目道具', type: 'image' },
  ],
  compare: [
    { id: 'compareNames', label: '项目名与图标', type: 'text' },
    { id: 'compareRows', label: '三行对照', type: 'text' },
    { id: 'compareFootnote', label: '底部一句', type: 'text' },
  ],
  process: [
    { id: 'processTitle', label: '流程标题', type: 'text' },
    { id: 'processIntro', label: '流程说明', type: 'text' },
    { id: 'processSteps', label: '流程步骤', type: 'text' },
  ],
  comparison: [
    { id: 'comparisonTitle', label: '对比标题', type: 'text' },
    { id: 'comparisonBody', label: '对比内容', type: 'text' },
  ],
  visit: [
    { id: 'visitTitle', label: '到店标题', type: 'text' },
    { id: 'visitSteps', label: '到店步骤', type: 'text' },
    { id: 'visitNote', label: '补充说明', type: 'text' },
  ],
  close: [
    { id: 'closeWatermark', label: 'Logo 半透明水印', type: 'brand' },
    { id: 'closeSlogan', label: '品牌口号', type: 'text' },
    { id: 'closePromises', label: '两项承诺', type: 'text' },
    { id: 'closeDock', label: '预约 Dock', type: 'process' },
    { id: 'decor', label: '项目道具', type: 'image' },
  ],
};

export function getLayersForCard(card) {
  const specific = CARD_LAYERS[card.type] || [];
  const hidden = new Set(card.hiddenLayers || []);
  return [...COMMON_LAYERS, ...specific].map((layer) => ({
    ...layer,
    visible: !hidden.has(layer.id),
  }));
}

export function isLayerVisible(card, layerId) {
  return !(card.hiddenLayers || []).includes(layerId);
}

export function toggleLayer(card, layerId, visible) {
  const next = new Set(card.hiddenLayers || []);
  if (visible) next.delete(layerId);
  else next.add(layerId);
  card.hiddenLayers = [...next];
  return card;
}
