import {
  type HTMLAttributes,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  DEFAULT_PHOTO_FLIP_ITEMS,
  normalizePhotoItems,
  queuePhotoOffset,
  type PhotoFlipItem,
  wrapPhotoIndex,
} from './photo-flip-model';
import './photo-flip.css';

export type { PhotoFlipItem } from './photo-flip-model';

export type PhotoFlipTheme = 'dark' | 'light';

export interface PhotoFlipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  photos?: readonly PhotoFlipItem[];
  theme?: PhotoFlipTheme;
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
}

type Direction = 'next' | 'previous';

interface FlipState {
  id: number;
  direction: Direction;
  target: number;
}

interface PhotoSliceProps {
  photo: PhotoFlipItem;
  side: 'left' | 'right';
  accessible?: boolean;
}

function PhotoSlice({ photo, side, accessible = false }: PhotoSliceProps) {
  return (
    <span className={`photo-flip__slice photo-flip__slice--${side}`}>
      <img
        src={photo.src}
        alt={accessible ? photo.alt : ''}
        className="photo-flip__image"
        style={{ objectPosition: photo.objectPosition ?? '50% 50%' }}
        draggable={false}
      />
    </span>
  );
}

export function PhotoFlip({
  photos = DEFAULT_PHOTO_FLIP_ITEMS,
  theme = 'dark',
  initialIndex = 0,
  onIndexChange,
  className,
  onKeyDown,
  style,
  ...props
}: PhotoFlipProps) {
  const normalizedPhotos = useMemo(() => normalizePhotoItems(photos), [photos]);
  const photoCount = normalizedPhotos.length;
  const firstIndex = wrapPhotoIndex(initialIndex, photoCount);
  const shouldReduceMotion = useReducedMotion() ?? false;
  const [currentIndex, setCurrentIndex] = useState(firstIndex);
  const [flip, setFlip] = useState<FlipState | null>(null);
  const [statusMessage, setStatusMessage] = useState(
    `第 ${firstIndex + 1} / ${photoCount} 张照片`,
  );

  const currentIndexRef = useRef(firstIndex);
  const flipRef = useRef<FlipState | null>(null);
  const flipIdRef = useRef(0);
  const queuedOffsetRef = useRef(0);
  const continuationTimerRef = useRef<number | null>(null);
  const startFlipRef = useRef<((direction: Direction) => boolean) | null>(null);

  const commitIndex = useCallback(
    (nextIndex: number) => {
      currentIndexRef.current = nextIndex;
      setCurrentIndex(nextIndex);
      setStatusMessage(`第 ${nextIndex + 1} / ${photoCount} 张照片`);
      onIndexChange?.(nextIndex);
    },
    [onIndexChange, photoCount],
  );

  const finishFlip = useCallback(
    (flipId: number) => {
      const activeFlip = flipRef.current;
      if (!activeFlip || activeFlip.id !== flipId) return;

      flipRef.current = null;
      setFlip(null);
      commitIndex(activeFlip.target);

      const queuedOffset = queuedOffsetRef.current;
      if (queuedOffset === 0) return;

      const direction: Direction = queuedOffset > 0 ? 'next' : 'previous';
      queuedOffsetRef.current -= queuedOffset > 0 ? 1 : -1;
      continuationTimerRef.current = window.setTimeout(() => {
        continuationTimerRef.current = null;
        startFlipRef.current?.(direction);
      }, 24);
    },
    [commitIndex],
  );

  const startFlip = useCallback(
    (direction: Direction) => {
      if (photoCount < 2 || flipRef.current) return false;

      const delta = direction === 'next' ? 1 : -1;
      const target = wrapPhotoIndex(currentIndexRef.current + delta, photoCount);

      if (shouldReduceMotion) {
        commitIndex(target);
        return true;
      }

      const nextFlip: FlipState = {
        id: ++flipIdRef.current,
        direction,
        target,
      };

      flipRef.current = nextFlip;
      setFlip(nextFlip);
      return true;
    },
    [commitIndex, photoCount, shouldReduceMotion],
  );

  useEffect(() => {
    startFlipRef.current = startFlip;
  }, [startFlip]);

  useEffect(() => {
    const nextInitial = wrapPhotoIndex(initialIndex, photoCount);
    const resetTimer = window.setTimeout(() => {
      flipRef.current = null;
      queuedOffsetRef.current = 0;
      currentIndexRef.current = nextInitial;
      setFlip(null);
      setCurrentIndex(nextInitial);
      setStatusMessage(`第 ${nextInitial + 1} / ${photoCount} 张照片`);
    }, 0);

    return () => window.clearTimeout(resetTimer);
  }, [initialIndex, photoCount]);

  useEffect(() => {
    const preloaders = normalizedPhotos.map(({ src }) => {
      const image = new Image();
      image.src = src;
      return image;
    });

    return () => {
      preloaders.forEach((image) => {
        image.src = '';
      });
    };
  }, [normalizedPhotos]);

  useEffect(
    () => () => {
      if (continuationTimerRef.current !== null) {
        window.clearTimeout(continuationTimerRef.current);
      }
    },
    [],
  );

  const navigate = useCallback(
    (direction: Direction) => {
      if (flipRef.current) {
        queuedOffsetRef.current = queuePhotoOffset(
          queuedOffsetRef.current,
          direction,
        );
        return;
      }

      startFlip(direction);
    },
    [startFlip],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      navigate('previous');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      navigate('next');
    }
  };

  const currentPhoto = normalizedPhotos[currentIndex];
  const targetPhoto = normalizedPhotos[flip?.target ?? currentIndex];
  const staticLeftPhoto = flip?.direction === 'previous' ? targetPhoto : currentPhoto;
  const staticRightPhoto = flip?.direction === 'next' ? targetPhoto : currentPhoto;
  const classNames = [
    'photo-flip',
    `photo-flip--${theme}`,
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...props}
      className={classNames}
      style={style}
      role="group"
      aria-label="可翻动的照片"
      aria-keyshortcuts="ArrowLeft ArrowRight"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <motion.div
        className="photo-flip__stage"
        initial={
          shouldReduceMotion
            ? { opacity: 0 }
            : { opacity: 0, rotateY: -8, scale: 0.96, y: 12 }
        }
        animate={{ opacity: 1, rotateY: 0, scale: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0.12 : 0.9,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        <div className="photo-flip__shadow" aria-hidden="true" />
        <div className="photo-flip__frame">
          <button
            type="button"
            className="photo-flip__panel photo-flip__panel--left"
            onClick={() => navigate('previous')}
            aria-label="查看上一张照片"
          >
            <PhotoSlice photo={staticLeftPhoto} side="left" accessible />
            <ChevronLeft
              className="photo-flip__edge-icon"
              size={22}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="photo-flip__panel photo-flip__panel--right"
            onClick={() => navigate('next')}
            aria-label="查看下一张照片"
          >
            <PhotoSlice photo={staticRightPhoto} side="right" />
            <ChevronRight
              className="photo-flip__edge-icon"
              size={22}
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </button>

          {flip ? (
            <motion.div
              key={flip.id}
              className={`photo-flip__turning photo-flip__turning--${flip.direction}`}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: flip.direction === 'next' ? -180 : 180 }}
              transition={{ duration: 0.52, ease: [0.33, 1, 0.68, 1] }}
              onAnimationComplete={() => finishFlip(flip.id)}
              aria-hidden="true"
            >
              <span className="photo-flip__face photo-flip__face--front">
                <PhotoSlice
                  photo={currentPhoto}
                  side={flip.direction === 'next' ? 'right' : 'left'}
                />
              </span>
              <span className="photo-flip__face photo-flip__face--back">
                <PhotoSlice
                  photo={targetPhoto}
                  side={flip.direction === 'next' ? 'left' : 'right'}
                />
              </span>
            </motion.div>
          ) : null}

          <span className="photo-flip__outline" aria-hidden="true" />
        </div>
      </motion.div>

      <div className="photo-flip__toolbar" aria-label="照片切换控制">
        <button
          type="button"
          className="photo-flip__control"
          onClick={() => navigate('previous')}
        >
          <ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Prev</span>
        </button>
        <span className="photo-flip__counter" aria-hidden="true">
          {String(currentIndex + 1).padStart(2, '0')} /{' '}
          {String(photoCount).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="photo-flip__control"
          onClick={() => navigate('next')}
        >
          <span>Next</span>
          <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>

      <p
        className="sr-only"
        role="status"
        aria-label="照片切换状态"
        aria-live="polite"
        aria-atomic="true"
      >
        {statusMessage}：{currentPhoto.alt}
      </p>
    </div>
  );
}
