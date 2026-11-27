const colors = {
  background: "#f7f7ff",
  surface: "#ffffff",
  primary: "#6d5ce8",
  primaryDark: "#4f46c7",
  primaryLight: "#ede9fe",
  secondary: "#4285f4",
  secondaryLight: "#e8f0fe",
  text: "#20213a",
  textSecondary: "#525774",
  muted: "#777b93",
  border: "#e7e8f1",
  success: "#168a68",
  successLight: "#e6f7f1",
  danger: "#c54458",
  dangerLight: "#fde8eb",
  warning: "#f59e0b",
  warningLight: "#fef3c7",
  card: "#ffffff",
  cardBorder: "#edf0f7",
  accent: "#8b5cf6",
  // Leaderboard medals
  gold: "#f59e0b",
  silver: "#94a3b8",
  bronze: "#b45309",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: "#20213a",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: "#6d5ce8",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};

export default colors;
