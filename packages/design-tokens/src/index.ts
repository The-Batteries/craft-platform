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

export const designTokens = {
  colors,
  typography,
  geometry,
} as const;

export type DesignTokens = typeof designTokens;
