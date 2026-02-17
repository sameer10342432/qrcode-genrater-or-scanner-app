const Colors = {
  light: {
    background: "#F5F7FA",
    surface: "#FFFFFF",
    surfaceSecondary: "#EEF1F5",
    text: "#0A1628",
    textSecondary: "#5A6B80",
    textTertiary: "#8E9AAF",
    tint: "#00B4D8",
    tintLight: "#E0F7FA",
    accent: "#FF6B35",
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
    border: "#E2E8F0",
    tabIconDefault: "#8E9AAF",
    tabIconSelected: "#00B4D8",
    overlay: "rgba(10, 22, 40, 0.5)",
    card: "#FFFFFF",
    scanFrame: "#00B4D8",
  },
  dark: {
    background: "#0A1628",
    surface: "#131E30",
    surfaceSecondary: "#1C2B3F",
    text: "#F0F4F8",
    textSecondary: "#8E9AAF",
    textTertiary: "#5A6B80",
    tint: "#00D4FF",
    tintLight: "#0A2A3F",
    accent: "#FF8C5A",
    success: "#34D399",
    warning: "#FBBF24",
    error: "#F87171",
    border: "#1C2B3F",
    tabIconDefault: "#5A6B80",
    tabIconSelected: "#00D4FF",
    overlay: "rgba(0, 0, 0, 0.7)",
    card: "#131E30",
    scanFrame: "#00D4FF",
  },
};

export default Colors;

export function useThemeColors(isDark: boolean) {
  return isDark ? Colors.dark : Colors.light;
}
