export const colors = {
  background: "#08090B",
  surface: "#101216",
  elevated: "#15181D",
  surfaceRaised: "#191D23",
  highlight: "#20252C",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.14)",
  text: "#F4F6F8",
  textSoft: "#C6CCD5",
  muted: "#8B93A0",
  faint: "#646C78",
  accent: "#1ED760",
  accentInk: "#05130A",
  accentSoft: "rgba(30, 215, 96, 0.14)",
  danger: "#F15E6C",
  dangerSoft: "rgba(241, 94, 108, 0.12)",
  overlay: "rgba(0, 0, 0, 0.55)",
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
