# Interactive 3D & Motion Showcase

> **已移到 Minest 3D 作品集，这个仓库不再更新。**
> 新版本：[玻璃弹珠](https://minest-app.vercel.app/interactive-3d/glass-marbles/index.html) · [贴纸工作室](https://minest-app.vercel.app/interactive-3d/sticker-studio/index.html) · [全部作品](https://minest-app.vercel.app/interactive-3d/index.html)
>
> Moved to the Minest 3D collection. This repository is kept as a read-only archive.

在线体验入口（GitHub Pages）：
- **作品合集首页**：https://peckzou.github.io/interactive-3d-showcase/
- **3D 光学玻璃弹珠微缩景观**：https://peckzou.github.io/interactive-3d-showcase/glass-marbles/
- **`yui.` 3D 立体撕贴纸工作室**：https://peckzou.github.io/interactive-3d-showcase/yui-stickers/

---

## 1. 3D 光学玻璃弹珠微缩景观 (`glass-marbles/`)

![3D Optical Glass Marbles](./previews/glass-marbles.png)

- 双层自定义 GLSL 光学球壳与曲面窗影反射、实时彩色聚焦焦散阴影。
- 6 颗专属 3D 球内微景与互动彩蛋：
  - **海浪与折纸小船**：拖拽 3D 滚转、动态高光与焦散。
  - **樱花枝**：点击抛起坠落弹跳，伴随玻璃弹跳声与阴影离地扩散。
  - **琥珀蝴蝶（`Golden Hour`）**：移动/拖拽光标环绕弹珠旋转光源，在桌面聚焦金色蝴蝶与书法焦散。
  - **雪花 + 新月（`Ad astra`）**：拖动两颗弹珠轻撞，唤醒星图与 `Ad astra` 光影。
  - **深蓝日出星云**：横向转动在球内渐显诗句 `You fell asleep. / I saved the sunrise for you.` 并化作烟雾消散。

---

## 2. `yui.` 3D 立体撕贴纸工作室 (`yui-stickers/`)

![yui. 3D Die-Cut Sticker Studio](./previews/yui-stickers.png)

- 复刻双开帘开场、炭黑大贴纸拼贴、肉球小旗、手写 `yui.` 逐笔绘制与可点击互动角色。
- **WebGL 3D 圆柱卷边贴合 & 撕贴物理**：点击即 3D 滚压贴平，悬停微翘角，拖拽可揭起换位重贴，双击/右键可撕下。
- **自作同款白边立体贴纸**：支持 **手绘画板**、**文字 / Emoji** 以及 **上传 PNG/JPG/SVG（自动去浅色背景 + 顺滑异形白边）**，并可导出高清 PNG。

---

## 本地运行

```bash
# 1. 运行 3D 光学玻璃弹珠
cd glass-marbles && npm install && npm run dev

# 2. 运行 yui. 3D 撕贴纸工作室
cd yui-stickers && npm install && npm run dev

# 一键构建完整 GitHub Pages 静态站点（输出至 ./site）
npm run build:site
```
