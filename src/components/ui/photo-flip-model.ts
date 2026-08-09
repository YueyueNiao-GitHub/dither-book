export interface PhotoFlipItem {
  id: string;
  src: string;
  alt: string;
  objectPosition?: string;
}

export const DEFAULT_PHOTO_FLIP_ITEMS: readonly PhotoFlipItem[] = [
  {
    id: 'kitten-in-cat-house',
    src: 'images/diandian-kitten-in-cat-house.webp',
    alt: '幼年点点猫待在猫窝里',
    objectPosition: '50% 48%',
  },
  {
    id: 'resting-in-basket',
    src: 'images/diandian-resting-in-basket.webp',
    alt: '点点猫蜷在编织篮里休息',
    objectPosition: '50% 50%',
  },
  {
    id: 'outdoor-walk',
    src: 'images/diandian-outdoor-walk.webp',
    alt: '点点猫在户外散步',
    objectPosition: '50% 44%',
  },
  {
    id: 'belly-up-on-floor',
    src: 'images/diandian-belly-up-on-floor.webp',
    alt: '点点猫仰躺在地板上',
    objectPosition: '50% 50%',
  },
  {
    id: 'second-birthday',
    src: 'images/diandian-second-birthday.webp',
    alt: '点点猫两岁生日时的照片',
    objectPosition: '50% 44%',
  },
  {
    id: 'night-vision',
    src: 'images/diandian-night-vision.webp',
    alt: '夜视画面里的幼年点点猫',
    objectPosition: '50% 50%',
  },
] as const;

export function normalizePhotoItems(
  source: readonly PhotoFlipItem[],
): readonly PhotoFlipItem[] {
  return source.length > 0 ? [...source] : [...DEFAULT_PHOTO_FLIP_ITEMS];
}

export function wrapPhotoIndex(index: number, itemCount: number): number {
  if (itemCount <= 0) return 0;
  return ((index % itemCount) + itemCount) % itemCount;
}

export function queuePhotoOffset(
  currentOffset: number,
  direction: 'next' | 'previous',
  limit = 8,
): number {
  const delta = direction === 'next' ? 1 : -1;
  return Math.max(-limit, Math.min(limit, currentOffset + delta));
}
