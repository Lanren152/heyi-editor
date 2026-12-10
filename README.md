# 和一团购头图编辑器（在线只读镜像）

在线地址：**https://lanren152.github.io/heyi-editor/**

V3.6 团购头图编辑器的完整静态部署版：四卡编辑、连续套图预览、材质切换、项目道具（可拖动的摆放区）、安全区参考线、文案校验、卡三互换、复制项目、撤销、JSON 导入导出、PNG/SVG 导出。

数据存在浏览器 localStorage，按项目分开保存；在线版与本地版互不影响。

## 更新

不要直接改本目录的运行文件。改完 `../编辑器/` 后运行：

```bash
cd ../编辑器 && node scripts/sync-online.mjs
cd ../在线编辑器 && git add -A && git commit -m "sync" && git push
```

GitHub Pages 会自动重建。仓库 `Lanren152/heyi-editor`，分支 `main`，根目录发布。
