export interface DitherBookPage {
  id: string;
  eyebrow?: string;
  title: string;
  body?: string;
  folio?: string;
  accent?: string;
}

export const DEFAULT_DITHER_BOOK_PAGES: readonly DitherBookPage[] = [
  {
    id: 'cover',
    eyebrow: 'DITHER / NOTES',
    title: 'A small book of moving pages.',
    body: '一本由光影、纸张与动作构成的数字小册。',
    folio: '01',
    accent: '#d6ff47',
  },
  {
    id: 'material',
    eyebrow: 'MATERIAL',
    title: 'Paper remembers the direction of touch.',
    body: '翻页不是两张画面的替换，而是一次有来处、有去向的移动。',
    folio: '02',
    accent: '#ff795c',
  },
  {
    id: 'rhythm',
    eyebrow: 'RHYTHM',
    title: 'Fast enough to feel responsive.',
    body: '手动翻页保留足够的重量，但不让动作阻碍阅读。',
    folio: '03',
    accent: '#7ce6ff',
  },
  {
    id: 'space',
    eyebrow: 'SPACE',
    title: 'Two pages share one quiet horizon.',
    body: '书脊是整个空间的锚点，阴影让两张平面拥有了厚度。',
    folio: '04',
    accent: '#bea7ff',
  },
  {
    id: 'input',
    eyebrow: 'INPUT',
    title: 'Click, tap, or use the arrow keys.',
    body: '相同的翻页逻辑对鼠标、触摸和键盘都保持可达。',
    folio: '05',
    accent: '#ffbb38',
  },
  {
    id: 'ending',
    eyebrow: 'CONTINUE',
    title: 'The last page is another beginning.',
    body: '页面首尾相连，让这本小书可以被反复翻阅。',
    folio: '06',
    accent: '#66dda6',
  },
] as const;

const blankPage = (index: number): DitherBookPage => ({
  id: `blank-${index}`,
  eyebrow: 'DITHER BOOK',
  title: '\u00a0',
  folio: String(index + 1).padStart(2, '0'),
});

export function normalizeBookPages(
  source: readonly DitherBookPage[],
): readonly DitherBookPage[] {
  const pages = source.length > 0 ? [...source] : [...DEFAULT_DITHER_BOOK_PAGES];

  if (pages.length === 1) {
    pages.push(blankPage(1));
  }

  if (pages.length % 2 !== 0) {
    pages.push(blankPage(pages.length));
  }

  return pages;
}

export function wrapSpreadIndex(index: number, spreadCount: number): number {
  if (spreadCount <= 0) return 0;
  return ((index % spreadCount) + spreadCount) % spreadCount;
}
