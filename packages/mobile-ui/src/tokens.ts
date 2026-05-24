export const TOKENS = {
  colors: {
    // Deep dark background
    background: '#0A0A0F',
    cardBackground: 'rgba(255, 255, 255, 0.05)',
    cardBackgroundOpaque: '#13131F',
    
    // Core Neon Brand Colors
    violet: '#7B2FBE',
    magenta: '#C026D3',
    cyan: '#06B6D4',
    
    // Status colors
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
    
    // Grayscale
    white: '#FFFFFF',
    text: '#FFFFFF',
    textSecondary: 'rgba(255, 255, 255, 0.6)',
    textMuted: 'rgba(255, 255, 255, 0.4)',
    border: 'rgba(255, 255, 255, 0.1)',
    borderActive: 'rgba(123, 47, 190, 0.5)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
  },
  radii: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    full: 9999,
  },
  typography: {
    sizes: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 18,
      xl: 20,
      xxl: 28,
      title: 32,
    },
    weights: {
      regular: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
  },
  shadows: {
    glow: {
      shadowColor: '#7B2FBE',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.5,
      shadowRadius: 10,
      elevation: 5,
    },
    card: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    },
  },
  blurFallbacks: {
    intensity: 'dark' as const,
    backgroundColor: 'rgba(10, 10, 15, 0.85)',
  },
};
