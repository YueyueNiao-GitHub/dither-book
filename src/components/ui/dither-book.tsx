import {
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DEFAULT_DITHER_BOOK_PAGES,
  normalizeBookPages,
  type DitherBookPage,
  wrapSpreadIndex,
} from './dither-book-model';
import './dither-book.css';

export type { DitherBookPage } from './dither-book-model';

export type DitherBookTheme = 'dark' | 'light';

export interface DitherBookProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  pages?: readonly DitherBookPage[];
  theme?: DitherBookTheme;
  compact?: boolean;
  autoIntro?: boolean;
  initialSpread?: number;
  onSpreadChange?: (spreadIndex: number) => void;
}

type Direction = 'next' | 'previous';
type FlipSource = 'intro' | 'manual';

interface FlipState {
  id: number;
  direction: Direction;
  target: number;
  duration: number;
  source: FlipSource;
}

interface BookSettings {
  pageInset: number;
  cornerRadius: number;
  creaseOpacity: number;
}

const DEFAULT_SETTINGS: BookSettings = {
  pageInset: 10,
  cornerRadius: 20,
  creaseOpacity: 11,
};

function PageContent({ page }: { page: DitherBookPage }) {
  const style = {
    '--page-accent': page.accent ?? '#151511',
  } as CSSProperties;

  return (
    <span className="dither-page__paper" style={style}>
      <span className="dither-page__header">
        <span>{page.eyebrow ?? 'DITHER BOOK'}</span>
        <span aria-hidden="true">·</span>
      </span>
      <span className="dither-page__content">
        <span className="dither-page__mark" aria-hidden="true" />
        <span className="dither-page__title">{page.title}</span>
        {page.body ? <span className="dither-page__body">{page.body}</span> : null}
      </span>
      <span className="dither-page__folio">{page.folio}</span>
    </span>
  );
}

export function DitherBook({
  pages = DEFAULT_DITHER_BOOK_PAGES,
  theme = 'dark',
  compact = false,
  autoIntro = true,
  initialSpread = 0,
  onSpreadChange,
  className,
  onKeyDown,
  ...props
}: DitherBookProps) {
  const normalizedPages = useMemo(() => normalizeBookPages(pages), [pages]);
  const spreadCount = normalizedPages.length / 2;
  const shouldReduceMotion = useReducedMotion() ?? false;
  const initialIndex = wrapSpreadIndex(initialSpread, spreadCount);
  const [currentSpread, setCurrentSpread] = useState(initialIndex);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const [introActive, setIntroActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    `第 ${initialIndex + 1} / ${spreadCount} 组页面`,
  );
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const currentSpreadRef = useRef(initialIndex);
  const flipRef = useRef<FlipState | null>(null);
  const flipIdRef = useRef(0);
  const introRemainingRef = useRef(0);
  const introCancelledRef = useRef(false);
  const introTimerRef = useRef<number | null>(null);
  const queuedDirectionRef = useRef<Direction | null>(null);
  const startFlipRef = useRef<
    ((direction: Direction, duration: number, source: FlipSource) => boolean) | null
  >(null);

  const settingsId = useId();
  const pageInsetId = `${settingsId}-page-inset`;
  const cornerRadiusId = `${settingsId}-corner-radius`;
  const creaseOpacityId = `${settingsId}-crease-opacity`;

  const cancelIntro = useCallback(() => {
    introCancelledRef.current = true;
    introRemainingRef.current = 0;
    setIntroActive(false);
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
  }, []);

  const commitSpread = useCallback(
    (nextSpread: number, announce: boolean) => {
      currentSpreadRef.current = nextSpread;
      setCurrentSpread(nextSpread);
      onSpreadChange?.(nextSpread);
      if (announce) {
        setStatusMessage(`第 ${nextSpread + 1} / ${spreadCount} 组页面`);
      }
    },
    [onSpreadChange, spreadCount],
  );

  const finishFlip = useCallback(
    (flipId: number) => {
      const activeFlip = flipRef.current;
      if (!activeFlip || activeFlip.id !== flipId) return;

      flipRef.current = null;
      setFlip(null);
      commitSpread(activeFlip.target, activeFlip.source === 'manual');

      const queuedDirection = queuedDirectionRef.current;
      if (queuedDirection) {
        queuedDirectionRef.current = null;
        window.setTimeout(() => {
          startFlipRef.current?.(queuedDirection, 0.45, 'manual');
        }, 24);
        return;
      }

      if (
        activeFlip.source === 'intro' &&
        !introCancelledRef.current &&
        introRemainingRef.current > 0
      ) {
        introTimerRef.current = window.setTimeout(() => {
          startFlipRef.current?.('next', 0.14, 'intro');
        }, 70);
      } else if (activeFlip.source === 'intro') {
        setIntroActive(false);
        setStatusMessage(`第 ${activeFlip.target + 1} / ${spreadCount} 组页面`);
      }
    },
    [commitSpread, spreadCount],
  );

  const startFlip = useCallback(
    (direction: Direction, duration: number, source: FlipSource) => {
      if (spreadCount < 2 || flipRef.current) return false;

      const delta = direction === 'next' ? 1 : -1;
      const target = wrapSpreadIndex(currentSpreadRef.current + delta, spreadCount);

      if (shouldReduceMotion) {
        commitSpread(target, source === 'manual');
        return true;
      }

      const nextFlip: FlipState = {
        id: ++flipIdRef.current,
        direction,
        target,
        duration,
        source,
      };

      if (source === 'intro') {
        introRemainingRef.current -= 1;
      }

      flipRef.current = nextFlip;
      setFlip(nextFlip);
      return true;
    },
    [commitSpread, shouldReduceMotion, spreadCount],
  );

  useEffect(() => {
    startFlipRef.current = startFlip;
  }, [startFlip]);

  useEffect(() => {
    const nextInitial = wrapSpreadIndex(initialSpread, spreadCount);
    const resetTimer = window.setTimeout(() => {
      currentSpreadRef.current = nextInitial;
      setCurrentSpread(nextInitial);
      setStatusMessage(`第 ${nextInitial + 1} / ${spreadCount} 组页面`);
    }, 0);

    return () => window.clearTimeout(resetTimer);
  }, [initialSpread, spreadCount]);

  useEffect(() => {
    introCancelledRef.current = false;

    if (!autoIntro || shouldReduceMotion || spreadCount < 2) {
      return;
    }

    introRemainingRef.current = 10;
    introTimerRef.current = window.setTimeout(() => {
      setIntroActive(true);
      startFlipRef.current?.('next', 0.14, 'intro');
    }, 300);

    return () => {
      introCancelledRef.current = true;
      if (introTimerRef.current !== null) {
        window.clearTimeout(introTimerRef.current);
      }
    };
  }, [autoIntro, shouldReduceMotion, spreadCount]);

  useEffect(
    () => () => {
      if (introTimerRef.current !== null) {
        window.clearTimeout(introTimerRef.current);
      }
    },
    [],
  );

  const navigate = useCallback(
    (direction: Direction) => {
      cancelIntro();
      if (flipRef.current) {
        queuedDirectionRef.current = direction;
        return;
      }
      startFlip(direction, 0.45, 'manual');
    },
    [cancelIntro, startFlip],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.target instanceof HTMLInputElement) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate('previous');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate('next');
    }
  };

  const activeTarget = flip?.target ?? currentSpread;
  const currentLeft = normalizedPages[currentSpread * 2];
  const currentRight = normalizedPages[currentSpread * 2 + 1];
  const targetLeft = normalizedPages[activeTarget * 2];
  const targetRight = normalizedPages[activeTarget * 2 + 1];
  const staticLeft = flip?.direction === 'previous' ? targetLeft : currentLeft;
  const staticRight = flip?.direction === 'next' ? targetRight : currentRight;

  const componentStyle = {
    '--page-inset': `${settings.pageInset}px`,
    '--page-radius': `${settings.cornerRadius}px`,
    '--crease-opacity': settings.creaseOpacity / 100,
  } as CSSProperties;

  const classNames = [
    'dither-book',
    `dither-book--${theme}`,
    compact ? 'dither-book--compact' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...props}
      className={classNames}
      style={{ ...componentStyle, ...props.style }}
      role="group"
      aria-label="可翻动的 3D 画册"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <motion.div
        className="dither-book__stage"
        initial={
          shouldReduceMotion
            ? { opacity: 0 }
            : {
                opacity: 0,
                rotateX: 12,
                rotateY: -10,
                rotateZ: -2,
                scale: 0.95,
              }
        }
        animate={{ opacity: 1, rotateX: 6, rotateY: -4, rotateZ: 0, scale: 1 }}
        transition={{ duration: shouldReduceMotion ? 0.12 : 1.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="dither-book__shadow" aria-hidden="true" />
        <div className="dither-book__spread">
          <button
            type="button"
            className="dither-page dither-page--left dither-page--static"
            onClick={() => navigate('previous')}
            aria-label="翻到上一组页面"
          >
            <PageContent page={staticLeft} />
          </button>
          <button
            type="button"
            className="dither-page dither-page--right dither-page--static"
            onClick={() => navigate('next')}
            aria-label="翻到下一组页面"
          >
            <PageContent page={staticRight} />
          </button>

          {flip ? (
            <motion.div
              key={flip.id}
              className={`dither-page dither-page--turning dither-page--${flip.direction}`}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: flip.direction === 'next' ? -180 : 180 }}
              transition={{
                duration: flip.duration,
                ease: flip.source === 'intro' ? 'linear' : [0.33, 1, 0.68, 1],
              }}
              onAnimationComplete={() => finishFlip(flip.id)}
              aria-hidden="true"
            >
              <span className="dither-page__face dither-page__face--front">
                <PageContent page={flip.direction === 'next' ? currentRight : currentLeft} />
              </span>
              <span className="dither-page__face dither-page__face--back">
                <PageContent page={flip.direction === 'next' ? targetLeft : targetRight} />
              </span>
            </motion.div>
          ) : null}

          <span className="dither-book__crease" aria-hidden="true" />
        </div>
      </motion.div>

      <div className="dither-book__toolbar" aria-label="画册翻页控制">
        <button
          type="button"
          className="dither-book__control"
          onClick={() => navigate('previous')}
        >
          <ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Prev</span>
        </button>
        <span className="dither-book__counter" aria-hidden="true">
          {String(currentSpread + 1).padStart(2, '0')} /{' '}
          {String(spreadCount).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="dither-book__control"
          onClick={() => navigate('next')}
        >
          <span>Next</span>
          <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <details className="dither-book__settings">
        <summary>
          <span>
            <SlidersHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />
            Settings
          </span>
          <span className="dither-book__settings-hint">
            {introActive ? '正在展开画册' : '调整纸张细节'}
          </span>
        </summary>

        <div className="dither-book__settings-grid">
          <label htmlFor={pageInsetId}>
            <span>
              页面留白 <output htmlFor={pageInsetId}>{settings.pageInset}px</output>
            </span>
            <input
              id={pageInsetId}
              type="range"
              min="0"
              max="30"
              value={settings.pageInset}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  pageInset: Number(event.target.value),
                }))
              }
            />
          </label>

          <label htmlFor={cornerRadiusId}>
            <span>
              内容圆角{' '}
              <output htmlFor={cornerRadiusId}>{settings.cornerRadius}px</output>
            </span>
            <input
              id={cornerRadiusId}
              type="range"
              min="0"
              max="40"
              value={settings.cornerRadius}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  cornerRadius: Number(event.target.value),
                }))
              }
            />
          </label>

          <label htmlFor={creaseOpacityId}>
            <span>
              书脊阴影{' '}
              <output htmlFor={creaseOpacityId}>{settings.creaseOpacity}%</output>
            </span>
            <input
              id={creaseOpacityId}
              type="range"
              min="0"
              max="40"
              value={settings.creaseOpacity}
              onChange={(event) =>
                setSettings((current) => ({
                  ...current,
                  creaseOpacity: Number(event.target.value),
                }))
              }
            />
          </label>

          <button
            type="button"
            className="dither-book__reset"
            onClick={() => setSettings(DEFAULT_SETTINGS)}
          >
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" />
            恢复默认
          </button>
        </div>
      </details>

      <p
        className="sr-only"
        role="status"
        aria-label="翻页状态"
        aria-live="polite"
        aria-atomic="true"
      >
        {statusMessage}
      </p>
    </div>
  );
}
