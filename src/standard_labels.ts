import type { LabelProps } from "$/types";

/**
 * Built-in standard NIIMBOT label templates.
 * Omitting `dpmm` and `unit` lets each template work in mm with whichever printer DPI
 * (203 / 300 dpi) the user currently has selected. For tailed labels, `width` includes
 * `tailLength` because `CustomCanvas.getLabelBounds()` subtracts the tail from total size.
 */
export interface StandardLabelTemplate extends Omit<LabelProps, "dpmm" | "unit" | "inputAreas"> {
  title: string;
  inputAreas?: LabelProps["inputAreas"];
}

export interface StandardLabelGroup {
  group: string;
  items: StandardLabelTemplate[];
}

export const STANDARD_LABEL_GROUPS: StandardLabelGroup[] = [
  {
    group: "D-Series (D11 / D110 / H1S / B18)",
    items: [
      { title: "12×22 mm", width: 22, height: 12, printDirection: "left", shape: "rounded_rect" },
      { title: "12×30 mm", width: 30, height: 12, printDirection: "left", shape: "rounded_rect" },
      { title: "12×40 mm", width: 40, height: 12, printDirection: "left", shape: "rounded_rect" },
      { title: "14×30 mm", width: 30, height: 14, printDirection: "left", shape: "rounded_rect" },
      { title: "14×40 mm", width: 40, height: 14, printDirection: "left", shape: "rounded_rect" },
      { title: "14×50 mm", width: 50, height: 14, printDirection: "left", shape: "rounded_rect" },
      { title: "15×30 mm", width: 30, height: 15, printDirection: "left", shape: "rounded_rect" },
      { title: "15×50 mm", width: 50, height: 15, printDirection: "left", shape: "rounded_rect" },
    ],
  },
  {
    group: "D101 (Up to 25 mm)",
    items: [
      { title: "25×30 mm", width: 30, height: 25, printDirection: "left", shape: "rounded_rect" },
      { title: "25×32 mm", width: 32, height: 25, printDirection: "left", shape: "rounded_rect" },
      { title: "25×50 mm", width: 50, height: 25, printDirection: "left", shape: "rounded_rect" },
      { title: "25×60 mm", width: 60, height: 25, printDirection: "left", shape: "rounded_rect" },
    ],
  },
  {
    group: "B-Series (B1 / B21 / B31)",
    items: [
      { title: "20×30 mm", width: 20, height: 30, printDirection: "top", shape: "rounded_rect" },
      { title: "30×20 mm", width: 30, height: 20, printDirection: "top", shape: "rounded_rect" },
      { title: "30×40 mm", width: 30, height: 40, printDirection: "top", shape: "rounded_rect" },
      { title: "30×50 mm", width: 30, height: 50, printDirection: "top", shape: "rounded_rect" },
      { title: "40×20 mm", width: 40, height: 20, printDirection: "top", shape: "rounded_rect" },
      { title: "40×30 mm", width: 40, height: 30, printDirection: "top", shape: "rounded_rect" },
      { title: "40×60 mm", width: 40, height: 60, printDirection: "top", shape: "rounded_rect" },
      { title: "48×30 mm", width: 48, height: 30, printDirection: "top", shape: "rounded_rect" },
      { title: "50×30 mm", width: 50, height: 30, printDirection: "top", shape: "rounded_rect" },
      { title: "50×50 mm", width: 50, height: 50, printDirection: "top", shape: "rounded_rect" },
      { title: "50×80 mm", width: 50, height: 80, printDirection: "top", shape: "rounded_rect" },
    ],
  },
  {
    group: "Round Labels",
    items: [
      { title: "Ø 25 mm Round", width: 25, height: 25, printDirection: "top", shape: "circle" },
      { title: "Ø 31 mm Round", width: 31, height: 31, printDirection: "top", shape: "circle" },
      { title: "Ø 40 mm Round", width: 40, height: 40, printDirection: "top", shape: "circle" },
      { title: "Ø 50 mm Round", width: 50, height: 50, printDirection: "top", shape: "circle" },
    ],
  },
  {
    group: "Cable Labels (T-Series)",
    items: [
      {
        title: "T12.5×74+35 (D11/D110/B18)",
        width: 109,
        height: 12.5,
        printDirection: "left",
        shape: "rounded_rect",
        split: "vertical",
        splitParts: 2,
        tailPos: "right",
        tailLength: 35,
        mirror: "none",
      },
      {
        title: "T25×38+40 (B1/B21)",
        width: 78,
        height: 25,
        printDirection: "left",
        shape: "rounded_rect",
        split: "horizontal",
        splitParts: 2,
        tailPos: "right",
        tailLength: 40,
        mirror: "none",
      },
      {
        title: "T25×30+45 (B1/B21)",
        width: 75,
        height: 25,
        printDirection: "left",
        shape: "rounded_rect",
        split: "horizontal",
        splitParts: 2,
        tailPos: "right",
        tailLength: 45,
        mirror: "none",
      },
      {
        title: "25×76 mm Wrap (B1/B21)",
        width: 76,
        height: 25,
        printDirection: "left",
        shape: "rounded_rect",
        split: "vertical",
        splitParts: 2,
        tailPos: "right",
        tailLength: 0,
        mirror: "none",
      },
    ],
  },
  {
    group: "Jewelry Tags",
    items: [
      {
        title: "25×30+45 mm Jewelry",
        width: 75,
        height: 25,
        printDirection: "left",
        shape: "rounded_rect",
        split: "horizontal",
        splitParts: 2,
        tailPos: "right",
        tailLength: 45,
        mirror: "none",
      },
      {
        title: "30×25+45 mm Jewelry",
        width: 70,
        height: 30,
        printDirection: "left",
        shape: "rounded_rect",
        split: "horizontal",
        splitParts: 2,
        tailPos: "right",
        tailLength: 45,
        mirror: "none",
      },
      {
        title: "30×70 mm Hang Tag",
        width: 30,
        height: 70,
        printDirection: "top",
        shape: "rounded_rect",
        split: "horizontal",
        splitParts: 2,
        mirror: "none",
      },
    ],
  },
  {
    group: "Wide Format (B3S / K3)",
    items: [
      { title: "40×70 mm", width: 40, height: 70, printDirection: "top", shape: "rounded_rect" },
      { title: "60×60 mm", width: 60, height: 60, printDirection: "top", shape: "rounded_rect" },
      { title: "70×40 mm", width: 70, height: 40, printDirection: "top", shape: "rounded_rect" },
      { title: "70×80 mm", width: 70, height: 80, printDirection: "top", shape: "rounded_rect" },
      { title: "70×100 mm", width: 70, height: 100, printDirection: "top", shape: "rounded_rect" },
      { title: "25×254 mm Wristband (K3)", width: 25, height: 254, printDirection: "top", shape: "rounded_rect" },
    ],
  },
];
