export const accent = "#00dc82";
export const accentInk = "#000000";

export const palette = {
  light: {
    background: "#effdf5",
    paper: "#ffffff",
    panel: "#f4f4f5",
    ink: "#000000",
    border: "#27272a",
    muted: "#52525b",
    base: "#b6b6be",
    grid: "#a1a1aa",
    idle: "#fafafa",
  },
  dark: {
    background: "#232327",
    paper: "#18181b",
    panel: "#27272a",
    ink: "#ebebeb",
    border: "#a1a1aa",
    muted: "#b4b4bd",
    base: "#52525b",
    grid: "#5b5b63",
    idle: "#353539",
  },
};

export type DiagramPalette = (typeof palette)["light" | "dark"];
