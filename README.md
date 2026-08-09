# Dither Book

一个无外部图片依赖的 React 3D 翻页组件，支持鼠标、触摸、键盘、循环翻页和减少动态效果。

## 使用

```tsx
import { DitherBook } from './components/ui/dither-book';

export default function Demo() {
  return <DitherBook theme="dark" />;
}
```

自定义内容：

```tsx
const pages = [
  {
    id: 'cover',
    eyebrow: 'ISSUE 01',
    title: 'Your page title',
    body: 'Optional supporting copy.',
    folio: '01',
    accent: '#d6ff47',
  },
  // 页数可以是奇数，组件会自动补齐最后一页。
];

<DitherBook pages={pages} theme="dark" autoIntro />;
```

## 能力

- 双页 `16:10` 舞台和 `2400px` CSS 3D 透视
- 左右页面、Prev / Next 按钮和键盘方向键翻页
- 首尾循环，快速操作会保留最后一次意图
- 首次挂载的快速翻书开场；`prefers-reduced-motion` 下不自动播放
- 可调页面留白、内容圆角和书脊阴影
- 稳定的 `aria-live` 页码通知、原生按钮语义和可见焦点
- 无图片热链，纸张纹理完全由 CSS 生成
- Vite `base: './'`，可直接部署到 GitHub Pages 子路径

## 开发

```bash
npm install
npm run dev
npm run lint
npm run test:run
npm run build
```

## 致谢与许可

交互概念受 [AMicro 的 DitherBook](https://amicro.vercel.app/) 启发。由于上游仓库许可证与单文件 SPDX 标记存在不一致，本项目没有复制该组件的源码，而是依据可见行为独立重写。

本项目自有代码采用 [MIT License](./LICENSE)。依赖项目 Motion 与 Lucide 依各自开源许可证使用。
