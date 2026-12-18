export type RovingKey = 'ArrowRight' | 'ArrowLeft' | 'Home' | 'End';

/**
 * Pure roving-tabindex math for horizontal tab lists.
 * Returns the index that should become selected/focused, wrapping at both ends.
 */
export function nextRovingIndex(
  currentIndex: number,
  count: number,
  key: RovingKey,
): number {
  if (count <= 0) return -1;
  const index = Math.min(Math.max(currentIndex, 0), count - 1);
  switch (key) {
    case 'ArrowRight':
      return (index + 1) % count;
    case 'ArrowLeft':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
  }
}

export function isRovingKey(key: string): key is RovingKey {
  return key === 'ArrowRight' || key === 'ArrowLeft' || key === 'Home' || key === 'End';
}

