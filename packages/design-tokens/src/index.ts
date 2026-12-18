export const colors = {
  canvas: {
    void: '#07090E',
    obsidian: '#0B0D14',
    panel: '#0D1019',
    elevated: '#121624',
    hover: '#181D2C',
  },
  border: {
    hairline: '#1E293B',
    strong: '#334155',
  },
  text: {
    primary: '#F1F5F9',
    secondary: '#CBD5E1',
    muted: '#94A3B8',
    subtle: '#64748B',
    inverse: '#07090E',
  },
  accent: {
    lime: '#D4FF00',
    limeSoft: '#E1FF4D',
    cyan: '#00E5FF',
    magenta: '#FF1F8E',
    magentaBright: '#FF3CA6',
    amber: '#F59E0B',
    emerald: '#34D399',
  },
  layer: {
    intelligence: {
      border: '#FF1F8E',
      glow: 'rgba(255, 31, 142, 0.45)',
      surfaceFrom: 'rgba(61, 11, 43, 0.92)',
      surfaceVia: 'rgba(109, 16, 72, 0.9)',
    },
    execution: {
      border: '#22D3EE',
      glow: 'rgba(0, 229, 255, 0.42)',
      surfaceFrom: 'rgba(8, 46, 66, 0.92)',
      surfaceVia: 'rgba(12, 78, 110, 0.9)',
    },
    record: {
      border: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.42)',
      surfaceFrom: 'rgba(61, 37, 6, 0.92)',
      surfaceVia: 'rgba(107, 62, 7, 0.9)',
    },
  },
} as const;

export const typography = {
  fontFamily: {
    display: '"Chakra Petch", ui-sans-serif, system-ui, sans-serif',
    sans: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  },
  scale: {
    hero: '2.25rem',
    h1: '1.5rem',
    h2: '0.875rem',
    body: '0.8125rem',
    caption: '0.6875rem',
    micro: '0.625rem',
  },
} as const;

export const geometry = {
  chamfer: {
    panel:
      'polygon(12px 0%, calc(100% - 12px) 0%, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0% calc(100% - 12px), 0% 12px)',
    card:
      'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)',
    sm:
      'polygon(7px 0%, calc(100% - 7px) 0%, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0% calc(100% - 7px), 0% 7px)',
  },
  spacing: {
    sidebarWidth: '220px',
    rightRailWidth: '296px',
    topBarHeight: '48px',
  },
} as const;

export const semantic = {
  surface: {
    void: colors.canvas.void,
    base: colors.canvas.obsidian,
    panel: colors.canvas.panel,
    raised: colors.canvas.elevated,
    interactive: colors.canvas.hover,
    overlay: 'rgba(7, 9, 14, 0.78)',
  },
  border: {
    subtle: colors.border.hairline,
    strong: colors.border.strong,
    focus: colors.accent.cyan,
  },
  text: {
    primary: colors.text.primary,
    secondary: colors.text.secondary,
    muted: colors.text.muted,
    disabled: colors.text.subtle,
    inverse: colors.text.inverse,
  },
  signal: {
    primary: colors.accent.lime,
    primarySoft: colors.accent.limeSoft,
    info: colors.accent.cyan,
    attention: colors.accent.magenta,
    warning: colors.accent.amber,
    positive: colors.accent.emerald,
  },
  status: {
    idle: colors.text.subtle,
    queued: colors.text.muted,
    running: colors.accent.cyan,
    blocked: colors.accent.amber,
    failed: colors.accent.magenta,
    succeeded: colors.accent.emerald,
    review: colors.accent.lime,
  },
} as const;

export const motion = {
  duration: {
    instant: '80ms',
    fast: '150ms',
    base: '240ms',
    slow: '380ms',
    deliberate: '600ms',
  },
  easing: {
    standard: 'cubic-bezier(0.2, 0, 0, 1)',
    enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
    exit: 'cubic-bezier(0.4, 0, 1, 1)',
    settle: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export const density = {
  control: {
    compact: '24px',
    comfortable: '28px',
    spacious: '32px',
  },
  row: {
    compact: '28px',
    comfortable: '36px',
    spacious: '44px',
  },
} as const;

export const spacing = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
} as const;

export const elevation = {
  flat: 'none',
  raised: '0 1px 0 0 rgba(255, 255, 255, 0.03) inset, 0 1px 2px rgba(0, 0, 0, 0.4)',
  overlay: '0 8px 24px rgba(0, 0, 0, 0.45)',
  modal: '0 24px 64px rgba(0, 0, 0, 0.6)',
} as const;

export const zIndex = {
  base: 0,
  rail: 20,
  dock: 30,
  overlay: 40,
  modal: 50,
  palette: 60,
  toast: 70,
} as const;

export const designTokens = {
  colors,
  semantic,
  typography,
  geometry,
  motion,
  density,
  spacing,
  elevation,
  zIndex,
} as const;

export type DesignTokens = typeof designTokens;
