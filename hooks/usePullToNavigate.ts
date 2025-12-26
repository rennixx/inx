import { useRef, useState, useCallback } from "react";

interface UsePullToNavigateProps {
  goToNext: () => void;
  goToPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
  threshold?: number;
}

interface UsePullToNavigateReturn {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: (e: React.TouchEvent) => void;
  pullOffset: number; // Actual pixel offset for transforming content
  pullProgress: number; // 0-1 for visual feedback
  isPulling: boolean;
  pullDirection: 'up' | 'down' | null;
  shouldNavigate: boolean;
  resetNavigation: () => void;
}

export function usePullToNavigate({
  goToNext,
  goToPrev,
  hasNext,
  hasPrev,
  threshold = 150,
}: UsePullToNavigateProps): UsePullToNavigateReturn {
  const [pullOffset, setPullOffset] = useState(0);
  const [pullProgress, setPullProgress] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [pullDirection, setPullDirection] = useState<'up' | 'down' | null>(null);
  const [shouldNavigate, setShouldNavigate] = useState(false);

  const startY = useRef(0);
  const isAtTop = useRef(false);
  const isAtBottom = useRef(false);
  const currentPullDirection = useRef<'up' | 'down' | null>(null);

  // Detect if device is touch-enabled
  const isTouchDevice = typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isTouchDevice) return;

    const touch = e.touches[0];
    startY.current = touch.clientY;

    // Check scroll position
    isAtTop.current = window.scrollY === 0;
    isAtBottom.current = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;

    setPullOffset(0);
    setPullProgress(0);
    setIsPulling(false);
    setPullDirection(null);
    setShouldNavigate(false);
    currentPullDirection.current = null;
  }, [isTouchDevice]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isTouchDevice) return;

    const touch = e.touches[0];
    const deltaY = touch.clientY - startY.current;

    // Determine pull direction
    const pullingDown = deltaY > 0;
    const pullingUp = deltaY < 0;

    // Check if at boundary and which direction to allow
    const canPullDown = isAtTop.current && hasPrev && pullingDown;
    const canPullUp = isAtBottom.current && hasNext && pullingUp;

    if (!canPullDown && !canPullUp) {
      // Not at a valid boundary, reset
      if (isPulling) {
        setPullOffset(0);
        setPullProgress(0);
        setIsPulling(false);
        setPullDirection(null);
        currentPullDirection.current = null;
      }
      return;
    }

    // Lock direction once established
    if (currentPullDirection.current === null) {
      currentPullDirection.current = canPullDown ? 'down' : 'up';
      setPullDirection(currentPullDirection.current);
    }

    // Don't allow changing direction mid-pull
    if ((currentPullDirection.current === 'down' && !canPullDown) ||
        (currentPullDirection.current === 'up' && !canPullUp)) {
      return;
    }

    setIsPulling(true);

    // Calculate offset with resistance (harder to pull as you go further)
    const absDelta = Math.abs(deltaY);
    let offset = absDelta;
    if (absDelta > threshold) {
      offset = threshold + (absDelta - threshold) * 0.5; // Resistance after threshold
    }

    setPullOffset(currentPullDirection.current === 'down' ? offset : -offset);
    setPullProgress(Math.min(absDelta / threshold, 1));
  }, [isTouchDevice, hasPrev, hasNext, threshold, isPulling]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isTouchDevice) return;

    const reachedThreshold = pullProgress >= 1;

    if (reachedThreshold) {
      // Trigger navigation
      setShouldNavigate(true);

      // Vibration feedback on mobile
      if ('vibrate' in navigator) {
        navigator.vibrate(50);
      }

      // Call the navigation function
      if (currentPullDirection.current === 'down') {
        goToPrev();
      } else if (currentPullDirection.current === 'up') {
        goToNext();
      }
    }

    // Reset state
    setPullOffset(0);
    setPullProgress(0);
    setIsPulling(false);
    setPullDirection(null);
    currentPullDirection.current = null;

    // Clear navigation flag after a delay
    setTimeout(() => setShouldNavigate(false), 300);
  }, [isTouchDevice, pullProgress, goToPrev, goToNext]);

  const resetNavigation = useCallback(() => {
    setShouldNavigate(false);
  }, []);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    pullOffset,
    pullProgress,
    isPulling,
    pullDirection,
    shouldNavigate,
    resetNavigation,
  };
}
