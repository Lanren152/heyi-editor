export const PROJECT_REGISTRY = Object.freeze([
  Object.freeze({ id: 'gu-fa-song-jin', title: '古法松筋推拿', preset: './presets/古法松筋推拿.json', kind: 'preset' }),
  Object.freeze({ id: 'zhuan-xiang-te-diao', title: '专项部位特调', preset: './presets/专项部位特调.json', kind: 'preset' }),
]);

export function getProjectDefinition(projectId) {
  return PROJECT_REGISTRY.find((item) => item.id === projectId) || null;
}

export async function loadProjectPreset(projectId) {
  const definition = getProjectDefinition(projectId);
  if (!definition) throw new Error(`找不到项目预设：${projectId}`);
  const response = await fetch(definition.preset, { cache: 'no-store' });
  if (!response.ok) throw new Error(`项目预设载入失败：${definition.title}`);
  return response.json();
}
