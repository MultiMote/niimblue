<script lang="ts">
  import type { LabelShape, LabelSplit, TailPosition } from "$/types";
  import type { PrintDirection } from "@mmote/niimbluelib";

  interface Props {
    width: number;
    height: number;
    printDirection: PrintDirection;
    shape?: LabelShape;
    split?: LabelSplit;
    splitParts?: number;
    tailPos?: TailPosition;
    tailLength?: number;
    maxWidth?: number;
    maxHeight?: number;
    caption?: string;
  }

  let {
    width,
    height,
    printDirection,
    shape = "rect",
    split = "none",
    splitParts = 2,
    tailPos = "right",
    tailLength = 0,
    maxWidth = 260,
    maxHeight = 84,
    caption,
  }: Props = $props();

  let geo = $derived.by(() => {
    const safeW = Math.max(width || 1, 1);
    const safeH = Math.max(height || 1, 1);
    const scale = Math.min(maxWidth / safeW, maxHeight / safeH);
    const svgW = Math.max(Math.round(safeW * scale), 14);
    const svgH = Math.max(Math.round(safeH * scale), 14);

    let bx = 0;
    let by = 0;
    let bw = svgW;
    let bh = svgH;
    let tailRect: { x: number; y: number; w: number; h: number } | null = null;

    if (shape !== "circle" && tailLength > 0) {
      const tLen = tailLength * scale;
      if (tailPos === "right") {
        const clamped = Math.min(tLen, svgW * 0.85);
        bw = Math.max(svgW - clamped, 8);
        const th = Math.max(4, Math.min(14, bh * 0.28));
        tailRect = { x: bx + bw - 2, y: by + (bh - th) / 2, w: clamped + 2, h: th };
      } else if (tailPos === "left") {
        const clamped = Math.min(tLen, svgW * 0.85);
        bx = clamped;
        bw = Math.max(svgW - clamped, 8);
        const th = Math.max(4, Math.min(14, bh * 0.28));
        tailRect = { x: 0, y: by + (bh - th) / 2, w: clamped + 2, h: th };
      } else if (tailPos === "bottom") {
        const clamped = Math.min(tLen, svgH * 0.85);
        bh = Math.max(svgH - clamped, 8);
        const tw = Math.max(4, Math.min(14, bw * 0.28));
        tailRect = { x: bx + (bw - tw) / 2, y: by + bh - 2, w: tw, h: clamped + 2 };
      } else if (tailPos === "top") {
        const clamped = Math.min(tLen, svgH * 0.85);
        by = clamped;
        bh = Math.max(svgH - clamped, 8);
        const tw = Math.max(4, Math.min(14, bw * 0.28));
        tailRect = { x: bx + (bw - tw) / 2, y: 0, w: tw, h: clamped + 2 };
      }
    }

    const r = shape === "rounded_rect" ? Math.min(6, bw / 4, bh / 4) : 0;
    const splitLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const parts = Math.max(1, Math.floor(splitParts || 1));

    if (shape !== "circle" && split !== "none" && parts >= 2) {
      for (let i = 1; i < parts; i++) {
        if (split === "horizontal") {
          const y = by + (bh / parts) * i;
          splitLines.push({ x1: bx + r, y1: y, x2: bx + bw - r, y2: y });
        } else if (split === "vertical") {
          const x = bx + (bw / parts) * i;
          splitLines.push({ x1: x, y1: by + r, x2: x, y2: by + bh - r });
        }
      }
    }

    return { svgW, svgH, bx, by, bw, bh, r, tailRect, splitLines };
  });
</script>

<div class="preview-stage position-relative d-inline-flex justify-content-center align-items-center">
  <svg
    width={geo.svgW}
    height={geo.svgH}
    viewBox={`0 0 ${geo.svgW} ${geo.svgH}`}
    role="img"
    aria-label={caption ?? `${width}×${height}`}>
    {#if geo.tailRect}
      <rect
        x={geo.tailRect.x}
        y={geo.tailRect.y}
        width={geo.tailRect.w}
        height={geo.tailRect.h}
        fill="#cfcfcf" />
    {/if}

    {#if shape === "circle"}
      <circle
        cx={geo.svgW / 2}
        cy={geo.svgH / 2}
        r={Math.min(geo.svgW, geo.svgH) / 2}
        fill="white" />
    {:else}
      <rect
        x={geo.bx}
        y={geo.by}
        width={geo.bw}
        height={geo.bh}
        rx={geo.r}
        ry={geo.r}
        fill="white" />
    {/if}

    {#each geo.splitLines as line, idx (idx)}
      <line
        x1={line.x1}
        y1={line.y1}
        x2={line.x2}
        y2={line.y2}
        stroke="#999"
        stroke-width="1.5"
        stroke-dasharray="4 3" />
    {/each}

    {#if printDirection === "left"}
      <line x1="1.5" y1="0" x2="1.5" y2={geo.svgH} stroke="#ff4646" stroke-width="3" />
    {:else}
      <line x1="0" y1="1.5" x2={geo.svgW} y2="1.5" stroke="#ff4646" stroke-width="3" />
    {/if}
  </svg>

  {#if caption}
    <span
      class="preview-caption"
      style={`left: ${geo.bx + geo.bw / 2}px; top: ${geo.by + geo.bh / 2}px; max-width: ${Math.max((shape === "circle" ? Math.min(geo.bw, geo.bh) : geo.bw) - 10, 12)}px;`}>
      {caption}
    </span>
  {/if}
</div>

<style>
  .preview-caption {
    position: absolute;
    transform: translate(-50%, -50%);
    background-color: rgba(255, 255, 255, 0.85);
    color: black;
    border-radius: 6px;
    padding: 1px 4px;
    font-size: 0.78rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    box-sizing: border-box;
    pointer-events: none;
  }
</style>
