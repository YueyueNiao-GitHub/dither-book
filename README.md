# Photo Flip

一个由照片本身主导的 React 3D 翻页组件。没有书籍、纸张或设置面板，只保留有辨识度的半页翻转和必要的导航。

仓库 URL 暂时保留 `dither-book`，以兼容已经发布的演示地址。

## 使用

```tsx
import { PhotoFlip } from './components/ui/photo-flip';

export default function Demo() {
  return <PhotoFlip theme="dark" />;
}
```

传入自己的照片：

```tsx
const photos = [
  {
    id: 'seaside',
    src: '/images/seaside.webp',
    alt: '傍晚海边的金色浪花',
    objectPosition: '50% 42%',
  },
  {
    id: 'mountain',
    src: '/images/mountain.webp',
    alt: '清晨云雾中的山脊',
  },
];

<PhotoFlip photos={photos} initialIndex={0} onIndexChange={console.log} />;
```

为了兼容首版 API，原来的简单用法仍然有效：

```tsx
import { DitherBook } from './components/ui/dither-book';

<DitherBook theme="dark" />;
```

## API

### `PhotoFlip`

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `photos` | `readonly PhotoFlipItem[]` | 内置 6 张照片 | 照片列表；空数组会回退到默认照片 |
| `theme` | `'dark' \| 'light'` | `'dark'` | 导航文字与边框主题 |
| `initialIndex` | `number` | `0` | 初始照片，超出范围会自动循环 |
| `onIndexChange` | `(index: number) => void` | — | 手动切换完成后的回调 |

`PhotoFlipItem` 包含必填的 `id`、`src`、`alt`，以及可选的 CSS `objectPosition`。

## 能力

- 单张照片填满 `4:3` 舞台，不再模拟书页、纸张和书脊
- 半幅照片通过 CSS 3D `rotateY` 完成方向明确的翻页
- 点击照片左右两侧、Prev / Next 和键盘方向键均可切换
- 首尾循环；快速连续操作会有序消费方向意图，不会叠层错乱
- `prefers-reduced-motion` 下直接切换，不播放 3D 动画
- 预加载照片，避免第一次翻到新照片时出现空白
- 原生按钮、可见焦点、语义化 `alt` 和 `aria-live` 状态通知
- 320px 起自适应，无图片热链
- Vite `base: './'`，可直接部署到 GitHub Pages 子路径

## 示例素材

默认照片复制自站点现有的点点猫照片，仅作为这个个人项目的组件演示素材。所有文件均保存在 `public/images/`，运行时没有第三方图片依赖。

## 开发

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run test:run
npm run build
npm audit
```

## 致谢与许可

半页翻转概念受 [AMicro 的 DitherBook](https://amicro.vercel.app/) 启发。由于上游仓库许可证与单文件 SPDX 标记存在不一致，本项目没有复制该组件源码，而是依据可见行为独立重写。

本项目自有代码采用 [MIT License](./LICENSE)。依赖项目 Motion 与 Lucide 依各自开源许可证使用。
