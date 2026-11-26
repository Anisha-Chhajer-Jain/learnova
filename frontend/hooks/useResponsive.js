import { Platform, useWindowDimensions } from "react-native";

/**
 * Simple responsive layout helper hook for Learnova.
 * Adapts spacing, font sizes, grid columns, and max content width
 * across small phones, standard phones, tablets, and web browsers.
 */
export default function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isSmallPhone = width < 360;
  const isCompactPhone = width < 420;
  const isTablet = width >= 600 && width < 1024;
  const isDesktop = width >= 1024;
  const isWide = width >= 600;
  const isLandscape = width > height;
  const isWeb = Platform.OS === "web";

  // Gentle font/element scaling based on a 390px phone baseline
  const rawScale = width / 390;
  const clampedScale = Math.min(1.18, Math.max(0.88, rawScale));

  function scale(size) {
    return Math.round(size * clampedScale);
  }

  const horizontalPadding = isDesktop ? 32 : isTablet ? 24 : isSmallPhone ? 14 : 20;
  const maxContentWidth = isDesktop ? 920 : isTablet ? 720 : 600;

  // Style to keep content centered and readable on tablets and web
  const centeredContainer = {
    width: "100%",
    maxWidth: isWide ? maxContentWidth : undefined,
    alignSelf: "center",
  };

  // Number of columns for card/KPI grids
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;

  // Responsive diameter for the circular focus timer
  const timerSize = Math.min(
    280,
    Math.max(190, Math.round(Math.min(width, height) * 0.56)),
  );

  // Modal / dialog max width
  const modalMaxWidth = isWide ? 520 : "100%";
  const dialogWidth = isWide ? 420 : "86%";

  return {
    width,
    height,
    isSmallPhone,
    isCompactPhone,
    isTablet,
    isDesktop,
    isWide,
    isLandscape,
    isWeb,
    horizontalPadding,
    maxContentWidth,
    centeredContainer,
    columns,
    timerSize,
    modalMaxWidth,
    dialogWidth,
    scale,
  };
}
