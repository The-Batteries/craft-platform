import { motion } from '@craft/design-tokens';

export type MotionPreference = 'full' | 'reduced';

export function resolveMotionPreference(
  mediaQueryList?: Pick<MediaQueryList, 'matches'> | null,
): MotionPreference {
  return mediaQueryList?.matches ? 'reduced' : 'full';
}

export function motionDuration(
  name: keyof typeof motion.duration,
  preference: MotionPreference = 'full',
): string {
  return preference === 'reduced' ? motion.duration.instant : motion.duration[name];
}

export function motionEasing(
  name: keyof typeof motion.easing,
  preference: MotionPreference = 'full',
): string {
  return preference === 'reduced' ? 'linear' : motion.easing[name];
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

