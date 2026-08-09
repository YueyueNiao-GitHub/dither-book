import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DitherBook, PhotoFlip } from './dither-book';
import type { PhotoFlipItem } from './photo-flip';
import {
  normalizePhotoItems,
  queuePhotoOffset,
  wrapPhotoIndex,
} from './photo-flip-model';

const photos: readonly PhotoFlipItem[] = [
  { id: 'one', src: 'one.webp', alt: '第一张照片' },
  { id: 'two', src: 'two.webp', alt: '第二张照片' },
  { id: 'three', src: 'three.webp', alt: '第三张照片' },
];

describe('photo helpers', () => {
  it('falls back to defaults without mutating custom collections', () => {
    const source = photos.slice(0, 2);
    const normalized = normalizePhotoItems(source);

    expect(source).toHaveLength(2);
    expect(normalized).toEqual(source);
    expect(normalized).not.toBe(source);
    expect(normalizePhotoItems([]).length).toBeGreaterThan(1);
  });

  it('wraps indices and combines rapid navigation intent safely', () => {
    expect(wrapPhotoIndex(3, 3)).toBe(0);
    expect(wrapPhotoIndex(-1, 3)).toBe(2);
    expect(queuePhotoOffset(0, 'next')).toBe(1);
    expect(queuePhotoOffset(1, 'previous')).toBe(0);
    expect(queuePhotoOffset(8, 'next')).toBe(8);
  });
});

describe('PhotoFlip', () => {
  it('renders photos and only the essential navigation controls', () => {
    render(<PhotoFlip photos={photos} />);

    expect(screen.getByRole('group', { name: '可翻动的照片' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '第一张照片' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '查看上一张照片' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '查看下一张照片' })).toBeInTheDocument();
    expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  });

  it('navigates, loops, announces changes, and supports arrow keys', () => {
    const onIndexChange = vi.fn();
    render(<PhotoFlip photos={photos} onIndexChange={onIndexChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('status', { name: '照片切换状态' })).toHaveTextContent(
      '第 2 / 3 张照片：第二张照片',
    );

    fireEvent.keyDown(screen.getByRole('group', { name: '可翻动的照片' }), {
      key: 'ArrowLeft',
    });
    expect(screen.getByRole('status', { name: '照片切换状态' })).toHaveTextContent(
      '第 1 / 3 张照片：第一张照片',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    expect(screen.getByRole('status', { name: '照片切换状态' })).toHaveTextContent(
      '第 3 / 3 张照片：第三张照片',
    );
    expect(onIndexChange).toHaveBeenCalledTimes(3);
  });

  it('keeps the original DitherBook import as a compatibility alias', () => {
    render(<DitherBook photos={photos} />);
    expect(screen.getByRole('group', { name: '可翻动的照片' })).toBeInTheDocument();
  });
});
