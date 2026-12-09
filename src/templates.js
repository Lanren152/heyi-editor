export const TEMPLATE_REGISTRY = {
  cover: {
    label: '项目封面',
    description: '认出项目并产生点击。',
    fields: [
      { path: 'data.projectName', label: '项目名称', type: 'text' },
      { path: 'data.description', label: '核心体验', type: 'text' },
    ],
  },
  audience: {
    label: '适合人群与特点',
    description: '帮助顾客对号入座，并理解核心体验。',
    fields: [
      { path: 'data.lead', label: '情境铺垫', type: 'text' },
      { path: 'data.main', label: '主表达', type: 'text' },
      { path: 'data.scenarios', label: '生活场景', type: 'list' },
      { path: 'data.features', label: '核心特点', type: 'features' },
    ],
  },
  process: {
    label: '项目介绍与流程',
    description: '预留给项目介绍、流程和服务边界。',
    fields: [
      { path: 'data.projectName', label: '标题', type: 'text' },
      { path: 'data.intro', label: '项目说明', type: 'textarea' },
      { path: 'data.steps', label: '流程步骤', type: 'list' },
    ],
  },
  compare: {
    label: '项目对比',
    description: '同一大类下的两个项目并列对照，帮助顾客选择。',
    fields: [
      { path: 'data.currentName', label: '当前项目（左，简称）', type: 'text' },
      { path: 'data.otherName', label: '对比项目（右，简称）', type: 'text' },
      { path: 'data.footnote', label: '底部一句', type: 'text' },
    ],
  },
  comparison: {
    label: '项目对比',
    description: '预留给不同项目或时长的选择说明。',
    fields: [
      { path: 'data.title', label: '标题', type: 'text' },
      { path: 'data.leftName', label: '左侧名称', type: 'text' },
      { path: 'data.leftText', label: '左侧说明', type: 'textarea' },
      { path: 'data.rightName', label: '右侧名称', type: 'text' },
      { path: 'data.rightText', label: '右侧说明', type: 'textarea' },
    ],
  },
  visit: {
    label: '到店与预约',
    description: '预留给预约、到店和服务前说明。',
    fields: [
      { path: 'data.title', label: '标题', type: 'text' },
      { path: 'data.steps', label: '到店步骤', type: 'list' },
      { path: 'data.note', label: '补充说明', type: 'textarea' },
    ],
  },
  close: {
    label: '门店承诺',
    description: '品牌口号、两项核心承诺与预约 Dock，作为全项目共用收尾图。',
    fields: [
      { path: 'data.slogan', label: '品牌口号', type: 'text' },
      { path: 'data.promises', label: '两项承诺', type: 'features' },
    ],
  },
};

export function getTemplate(type) {
  return TEMPLATE_REGISTRY[type] || TEMPLATE_REGISTRY.cover;
}

export function getTemplateLabel(type) {
  return getTemplate(type).label;
}
