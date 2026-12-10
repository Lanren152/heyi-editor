import { renderProject, renderSeriesBackground, sliceCard } from './svg.js';

function downloadBlob(blob, fileName) {
  if (!(blob instanceof Blob) || blob.size === 0) throw new Error(`${fileName} 生成失败：文件内容为空。`);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function downloadText(text, fileName, type = 'application/json;charset=utf-8') {
  downloadBlob(new Blob([text], { type }), fileName);
}

function svgDataUri(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

async function inlineAssetPaths(svg) {
  const assets = [
    ['assets/material-v3/card-01-1920x1080-v3.5.png', 'image/png'],
    ['assets/material-v3/card-02-1920x1080-v3.5.png', 'image/png'],
    ['assets/material-v3/card-03-1920x1080-v3.5.png', 'image/png'],
    ['assets/material-v3/card-04-1920x1080-v3.5.png', 'image/png'],
    ['assets/material-v3/panorama-base-paper-v1.png', 'image/png'],
    ['assets/material-v3/panorama-coffee-masses-v1.png', 'image/png'],
    ['assets/material-v3/panorama-bottom-ribbon-formal-a-v1.png', 'image/png'],
    ['assets/material-v3/panorama-bottom-ribbon-flow-v1.png', 'image/png'],
    ['assets/material-v3/panorama-bottom-ribbon-silk-v1.png', 'image/png'],
    ['assets/material-v3/panorama-bottom-ribbon-gold-v1.png', 'image/png'],
    ['assets/material-v3/panorama-bottom-ribbon-amber-v1.png', 'image/png'],
    ['assets/material-v3/panorama-top-atmosphere-v1.png', 'image/png'],
  ];
  const decorAssets = [...svg.matchAll(/href="(assets\/props\/[^"]+)"/g)].map((match) => match[1]);
  for (const path of new Set(decorAssets)) {
    assets.push([path, path.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/png']);
  }
  let output = svg;
  for (const [path, mime] of assets) {
    if (!output.includes(path)) continue;
    try {
      const response = await fetch(path);
      if (!response.ok) throw new Error(`无法读取 ${path}`);
      const encoded = arrayBufferToBase64(await response.arrayBuffer());
      // 只替换 href 里的引用：路径同时写在 data-decor-src 这类属性里，
      // 全串替换会把整段 base64 复制进属性，SVG 体积白翻一倍。
      output = output.replaceAll(`href="${path}"`, `href="data:${mime};base64,${encoded}"`);
    } catch (error) {
      throw new Error(`材质资源载入失败：${path}。${error.message}`);
    }
  }
  return output;
}

export async function prepareSvg(svg) {
  return inlineAssetPaths(svg);
}

export async function svgToPngBlob(svg, width, height) {
  const prepared = await prepareSvg(svg);
  const image = new Image();
  image.decoding = 'async';
  image.src = svgDataUri(prepared);
  await new Promise((resolve, reject) => {
    image.onload = resolve;
    image.onerror = () => reject(new Error('SVG 转 PNG 失败，请确认编辑器通过本地服务器打开。'));
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('PNG 导出失败：浏览器无法创建 Canvas 绘图上下文。');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob || blob.size === 0) {
        reject(new Error('PNG 导出失败：浏览器未生成有效文件。'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function exportSvg(project, mode = 'panorama', index = 0) {
  const svg = mode === 'card' ? sliceCard(project, index) : mode === 'background' ? renderSeriesBackground(project, 4) : renderProject(project);
  const prepared = await prepareSvg(svg);
  const name = mode === 'card' ? `heyi-card-${index + 1}.svg` : mode === 'background' ? 'heyi-four-card-background.svg' : 'heyi-panorama.svg';
  downloadText(prepared, name, 'image/svg+xml;charset=utf-8');
}

export async function exportPng(project, mode = 'panorama', index = 0, scale = 1) {
  const svg = mode === 'card' ? sliceCard(project, index) : mode === 'background' ? renderSeriesBackground(project, 4) : renderProject(project);
  const width = mode === 'card' ? 1920 : mode === 'background' ? 4 * 1920 : project.cards.length * 1920;
  const height = 1080;
  const blob = await svgToPngBlob(svg, width * scale, height * scale);
  const name = mode === 'card' ? `heyi-card-${index + 1}.png` : mode === 'background' ? 'heyi-four-card-background.png' : 'heyi-panorama.png';
  downloadBlob(blob, name);
}

export async function exportThumbnail(project, index = 0) {
  const svg = sliceCard(project, index);
  const blob = await svgToPngBlob(svg, 640, 360);
  downloadBlob(blob, `heyi-card-${index + 1}-thumb.png`);
}

export function exportJson(project, serializeProject) {
  downloadText(serializeProject(project), 'heyi-groupbuy-project.json');
}

export function exportManifest(project) {
  const files = ['heyi-groupbuy-project.json', 'heyi-panorama.svg', 'heyi-panorama.png', 'heyi-four-card-background.svg', 'heyi-four-card-background.png'];
  project.cards.forEach((_, index) => files.push(`heyi-card-${index + 1}.svg`, `heyi-card-${index + 1}.png`, `heyi-card-${index + 1}-thumb.png`));
  downloadText(JSON.stringify({ generatedAt: new Date().toISOString(), cardCount: project.cards.length, files }, null, 2), 'heyi-export-manifest.json');
}
