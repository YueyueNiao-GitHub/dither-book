import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  DitherBook,
  type DitherBookPage,
} from './dither-book';
import { normalizeBookPages, wrapSpreadIndex } from './dither-book-model';

const pages: readonly DitherBookPage[] = [
  { id: 'one', title: 'One', folio: '01' },
  { id: 'two', title: 'Two', folio: '02' },
  { id: 'three', title: 'Three', folio: '03' },
  { id: 'four', title: 'Four', folio: '04' },
];

describe('page helpers', () => {
  it('pads odd page collections without mutating the source', () => {
    const source = pages.slice(0, 3);
    const normalized = normalizeBookPages(source);

    expect(source).toHaveLength(3);
    expect(normalized).toHaveLength(4);
    expect(normalized[3].id).toBe('blank-3');
  });

  it('wraps spread indices in both directions', () => {
    expect(wrapSpreadIndex(2, 2)).toBe(0);
    expect(wrapSpreadIndex(-1, 2)).toBe(1);
  });
});

describe('DitherBook', () => {
  it('renders semantic page controls and labelled settings', () => {
    render(<DitherBook pages={pages} autoIntro={false} />);

    expect(screen.getByRole('group', { name: '可翻动的 3D 画册' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '翻到上一组页面' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '翻到下一组页面' })).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: /^页面留白/ })).toHaveValue('10');
    expect(screen.getByRole('slider', { name: /^内容圆角/ })).toHaveValue('20');
    expect(screen.getByRole('slider', { name: /^书脊阴影/ })).toHaveValue('11');
  });

  it('navigates, loops, announces manual changes, and supports arrow keys', () => {
    const onSpreadChange = vi.fn();
    render(
      <DitherBook
        pages={pages}
        autoIntro={false}
        onSpreadChange={onSpreadChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('status', { name: '翻页状态' })).toHaveTextContent(
      '第 2 / 2 组页面',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('status', { name: '翻页状态' })).toHaveTextContent(
      '第 1 / 2 组页面',
    );

    fireEvent.keyDown(screen.getByRole('group', { name: '可翻动的 3D 画册' }), {
      key: 'ArrowLeft',
    });
    expect(screen.getByRole('status', { name: '翻页状态' })).toHaveTextContent(
      '第 2 / 2 组页面',
    );
    expect(onSpreadChange).toHaveBeenCalledTimes(3);
  });
});
