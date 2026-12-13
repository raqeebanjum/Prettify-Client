import { Platform } from "react-native";

export const colors = {
  background: "#0C0B0A",
  surface: "#141210",
  elevated: "#1A1714",
  surfaceRaised: "#201C18",
  highlight: "#2A251F",
  border: "rgba(243, 238, 228, 0.08)",
  borderStrong: "rgba(243, 238, 228, 0.16)",
  text: "#F3EEE4",
  textSoft: "#D7CFC0",
  muted: "#A69C8C",
  faint: "#857C6E",
  accent: "#D9A441",
  accentInk: "#171006",
  accentSoft: "rgba(217, 164, 65, 0.14)",
  accentBorder: "rgba(217, 164, 65, 0.55)",
  danger: "#E06C5A",
  dangerSoft: "rgba(224, 108, 90, 0.12)",
  dangerBorder: "rgba(224, 108, 90, 0.28)",
  dangerText: "#FFC2B8",
  overlay: "rgba(0, 0, 0, 0.55)",
};

export const fonts = {
  display: Platform.OS === "ios" ? "Baskerville" : "serif",
};

export const shadow = {
  card: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.35,
    shadowRadius: 28,
    elevation: 8,
  },
  soft: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 4,
  },
  glow: {
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 6,
  },
};

export const layout = {
  gutter: 20,
  maxContent: 720,
};
