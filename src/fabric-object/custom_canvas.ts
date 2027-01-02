import * as fabric from "fabric";
import { DEFAULT_LABEL_PROPS, getGridStepPx } from "$/defaults";
import type { InputArea, LabelProps } from "$/types";
import { LabelPropsUtils } from "$/utils/label_props_utils";

type LabelBounds = {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  width: number;
  height: number;
};
type FoldSegment = { start: number; end: number };
type FoldInfo = {
  axis: "vertical" | "horizontal" | "none";
  points: number[];
  segments: FoldSegment[];
};
type MirrorInfo = { pos: fabric.Point; flip: boolean };

type DeadZone = { x: number; y: number; w: number; h: number; borderX?: number; borderY?: number };

export class CustomCanvas extends fabric.Canvas {
  private labelProps: LabelProps = DEFAULT_LABEL_PROPS;
  private readonly SEPARATOR_LINE_WIDTH = 2;
  private readonly ROUND_RADIUS = 10;
  private readonly TAIL_WIDTH = 40;
  private readonly GRAY = "#CFCFCF";
  private readonly MIRROR_GHOST_COLOR = "rgba(0, 0, 0, 0.3)";
  private readonly MIRROR_GHOST_ALPHA = 0.35;
  private readonly MIRROR_GHOST_BOX_FILL = "rgba(0, 0, 0, 0.08)";
  private readonly DEAD_ZONE_COLOR = "rgba(255, 70, 70, 0.5)";
  private readonly INPUT_AREA_COLOR = "rgba(70, 255, 70, 0.5)";
  private readonly ZONE_HATCHING_STEP = 8;
  private printheadSize: number = -1;
  private customBackground: boolean = true;
  private highlightMirror: boolean = true;
  private gridEnabled: boolean = false;
  private virtualZoomRatio: number = 1;
  onZoomChange?: (zoom: number) => void;

  constructor(
    el?: string | HTMLCanvasElement,
    options?: fabric.TOptions<fabric.CanvasOptions>,
  ) {
    super(el, options);
    this.setupZoomAndPan();
    this.preserveObjectStacking = true;

    // Fabric only redraws the upper overlay on selection changes; force a lower-canvas
    // redraw so the mirrored preview's dashed selection box appears/disappears immediately.
    const refreshMirrorSelection = () => {
      if (this.highlightMirror && (this.labelProps.mirror === "copy" || this.labelProps.mirror === "flip")) {
        this.requestRenderAll();
      }
    };
    this.on("selection:created", refreshMirrorSelection);
    this.on("selection:updated", refreshMirrorSelection);
    this.on("selection:cleared", refreshMirrorSelection);
  }

  private setupZoomAndPan() {
    this.on("mouse:wheel", (opt) => {
      const event = opt.e as WheelEvent;

      if (event.ctrlKey) {
        event.preventDefault();

        const delta = event.deltaY;
        if (delta > 0) {
          this.virtualZoomOut();
        } else {
          this.virtualZoomIn();
        }
      }
    });

    const container = this.getElement().parentElement;
    if (!container) return;

    let initialPinchDistance = 0;
    let initialZoom = 1;
    let lastMidPoint = { x: 0, y: 0 };

    container.addEventListener(
        "touchstart",
        (e: TouchEvent) => {
          if (e.touches.length === 2) {
            this.selection = false;
            this.discardActiveObject();

            const touch1 = e.touches[0];
            const touch2 = e.touches[1];

            initialPinchDistance = Math.hypot(
                touch1.clientX - touch2.clientX,
                touch1.clientY - touch2.clientY,
            );
            initialZoom = this.getVirtualZoom();

            lastMidPoint = {
              x: (touch1.clientX + touch2.clientX) / 2,
              y: (touch1.clientY + touch2.clientY) / 2,
            };
          }
        },
        { passive: false },
    );

    container.addEventListener(
        "touchmove",
        (e: TouchEvent) => {
          if (e.touches.length === 2) {
            e.preventDefault();

            const touch1 = e.touches[0];
            const touch2 = e.touches[1];

            // Zoom
            const currentPinchDistance = Math.hypot(
                touch1.clientX - touch2.clientX,
                touch1.clientY - touch2.clientY,
            );

            if (initialPinchDistance > 0) {
              const newZoom = currentPinchDistance / initialPinchDistance * initialZoom;
              if (Math.abs(newZoom - this.virtualZoomRatio) > 0.02) {
                if (isFinite(newZoom) && newZoom > 0) {
                  this.virtualZoom(newZoom);
                }
              }
            }

            // Pan
            const currentMidPoint = {
              x: (touch1.clientX + touch2.clientX) / 2,
              y: (touch1.clientY + touch2.clientY) / 2,
            };

            const dx = currentMidPoint.x - lastMidPoint.x;
            const dy = currentMidPoint.y - lastMidPoint.y;

            const wrapper = this.getElement().closest(".canvas-wrapper");
            if (wrapper) {
              wrapper.scrollLeft -= dx;
              wrapper.scrollTop -= dy;
            }
            lastMidPoint = currentMidPoint;
          }
        },
        { passive: false },
    );

    const stopTouch = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        // If not adding this delay, it could happen that objects are selected after zooming/panning
        setTimeout(() => {
          this.selection = true;
        }, 10);
      }
    };
    container.addEventListener("touchend", stopTouch);
    container.addEventListener("touchcancel", stopTouch);
  }

  public virtualZoom(newZoom: number) {
    this.virtualZoomRatio = Math.min(Math.max(0.25, newZoom), 4);
    this.setDimensions(
      {
        width: this.virtualZoomRatio * this.getWidth() + "px",
        height: this.virtualZoomRatio * this.getHeight() + "px",
      },
      { cssOnly: true },
    );
    if (this.onZoomChange) {
      this.onZoomChange(this.virtualZoomRatio);
    }
  }

  public virtualZoomIn() {
    this.virtualZoom(this.virtualZoomRatio * 1.05);
  }

  public virtualZoomOut() {
    this.virtualZoom(this.virtualZoomRatio * 0.95);
  }

  public getVirtualZoom(): number {
    return this.virtualZoomRatio;
  }

  public resetVirtualZoom() {
    this.virtualZoom(1);
  }

  setLabelProps(value: LabelProps) {
    this.labelProps = value;
    this.requestRenderAll();
  }

  setCustomBackground(value: boolean) {
    this.customBackground = value;
  }

  setHighlightMirror(value: boolean) {
    this.highlightMirror = value;
  }

  setGridEnabled(value: boolean) {
    this.gridEnabled = value;
    this.requestRenderAll();
  }

  /** Grid step in pixels, accounting for label unit and DPI */
  getGridStep(): number {
    return getGridStepPx(this.labelProps);
  }

  setPrintheadSize(value: number) {
    this.printheadSize = value;
    this.requestRenderAll();
  }

  /** Get label bounds without tail */
  getLabelBounds(): LabelBounds {
    let endX = this.width ?? 1;
    let endY = this.height ?? 1;
    let startX = 0;
    let startY = 0;
    const tailLength = LabelPropsUtils.tailLengthToPx(this.labelProps);

    if (this.labelProps.tailPos === "right") {
      endX -= tailLength;
    } else if (this.labelProps.tailPos === "bottom") {
      endY -= tailLength;
    } else if (this.labelProps.tailPos === "left") {
      startX += tailLength;
    } else if (this.labelProps.tailPos === "top") {
      startY += tailLength;
    }

    const width = endX - startX;
    const height = endY - startY;

    return { startX, startY, endX, endY, width, height };
  }

  /** Get fold line position for splitted labels */
  getFoldInfo(): FoldInfo {
    const bb = this.getLabelBounds();
    const points: number[] = [];
    const segments: FoldSegment[] = [];
    const splitParts = this.labelProps.splitParts ?? 2;

    if (splitParts < 2) {
      return { axis: "none", points, segments };
    }

    if (this.labelProps.split === "horizontal") {
      const segmentHeight = bb.height / splitParts;
      let lastY: number = bb.startY;

      for (let i = 1; i < splitParts; i++) {
        const y =
          bb.startY + segmentHeight * i - this.SEPARATOR_LINE_WIDTH / 2 + 1;
        points.push(y);
        segments.push({ start: lastY, end: y });
        lastY = y;
      }

      segments.push({ start: lastY, end: bb.endY });

      return { axis: "horizontal", points, segments };
    } else if (this.labelProps.split === "vertical") {
      const segmentWidth = bb.width / splitParts;
      let lastX: number = bb.startX;

      for (let i = 1; i < splitParts; i++) {
        const x =
          bb.startX + segmentWidth * i - this.SEPARATOR_LINE_WIDTH / 2 + 1;
        points.push(x);
        segments.push({ start: lastX, end: x });
        lastX = x;
      }

      segments.push({ start: lastX, end: bb.endX });

      return { axis: "vertical", points, segments };
    }

    return { axis: "none", points, segments };
  }

  override _renderBackground(ctx: CanvasRenderingContext2D) {
    if (this.width === undefined || this.height === undefined) {
      return;
    }

    ctx.save();
    ctx.fillStyle = "white";

    // Draw simple white background and exit
    if (!this.customBackground) {
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
      return;
    }

    // Disable further actions for circle labels, just render
    if (this.labelProps.shape === "circle") {
      ctx.beginPath();
      ctx.arc(this.width / 2, this.height / 2, this.height / 2, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      return;
    }

    let roundRadius = this.ROUND_RADIUS;
    const bb = this.getLabelBounds();
    const fold = this.getFoldInfo();

    if (this.labelProps.shape !== "rounded_rect") {
      roundRadius = 0;
    }

    // Draw tail
    ctx.fillStyle = this.GRAY;

    ctx.beginPath();
    if (LabelPropsUtils.tailLengthToPx(this.labelProps) > 0) {
      if (this.labelProps.tailPos === "right") {
        ctx.rect(
          bb.endX - roundRadius,
          bb.endY / 2 - this.TAIL_WIDTH / 2,
          this.width - bb.endX + roundRadius,
          this.TAIL_WIDTH,
        );
      } else if (this.labelProps.tailPos === "bottom") {
        ctx.rect(
          bb.endX / 2 - this.TAIL_WIDTH / 2,
          bb.endY - roundRadius,
          this.TAIL_WIDTH,
          this.height - bb.endY + roundRadius,
        );
      } else if (this.labelProps.tailPos === "left") {
        ctx.rect(
          0,
          bb.endY / 2 - this.TAIL_WIDTH / 2,
          bb.startX + roundRadius,
          this.TAIL_WIDTH,
        );
      } else if (this.labelProps.tailPos === "top") {
        ctx.rect(
          bb.endX / 2 - this.TAIL_WIDTH / 2,
          0,
          this.TAIL_WIDTH,
          bb.startY + roundRadius,
        );
      }
    }
    ctx.fill();

    // Draw label(s)
    ctx.fillStyle = "white";

    ctx.beginPath();

    const splitParts = this.labelProps.splitParts ?? 2;

    if (this.labelProps.shape === "rounded_rect") {
      if (this.labelProps.split === "horizontal") {
        const segmentHeight = bb.height / splitParts;
        ctx.roundRect(
          bb.startX,
          bb.startY,
          bb.width,
          segmentHeight,
          roundRadius,
        ); // First part
        fold.points.forEach((y) =>
          ctx.roundRect(bb.startX, y, bb.width, segmentHeight, roundRadius),
        ); // Other parts
      } else if (this.labelProps.split === "vertical") {
        const segmentWidth = bb.width / splitParts;
        ctx.roundRect(
          bb.startX,
          bb.startY,
          segmentWidth,
          bb.height,
          roundRadius,
        ); // First part
        fold.points.forEach((x) =>
          ctx.roundRect(x, bb.startY, segmentWidth, bb.height, roundRadius),
        ); // Other parts
      } else {
        ctx.roundRect(0, 0, this.width, this.height, roundRadius);
      }
    } else {
      ctx.rect(bb.startX, bb.startY, bb.width, bb.height);
    }

    ctx.fill();

    // Draw separator

    ctx.strokeStyle = this.GRAY;
    ctx.lineWidth = this.SEPARATOR_LINE_WIDTH;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();

    if (fold.axis === "horizontal") {
      fold.points.forEach((x) => {
        ctx.moveTo(bb.startX + roundRadius, x);
        ctx.lineTo(bb.endX - roundRadius, x);
      });
    } else if (fold.axis === "vertical") {
      fold.points.forEach((y) => {
        ctx.moveTo(y, bb.startY + roundRadius);
        ctx.lineTo(y, bb.endY - roundRadius);
      });
    }

    ctx.stroke();

    // Draw grid
    if (this.gridEnabled) {
      ctx.setLineDash([]);

      const drawLines = (step: number, color: string, lineWidth: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.beginPath();
        for (let x = bb.startX + step; x < bb.endX; x += step) {
          ctx.moveTo(x, bb.startY);
          ctx.lineTo(x, bb.endY);
        }
        for (let y = bb.startY + step; y < bb.endY; y += step) {
          ctx.moveTo(bb.startX, y);
          ctx.lineTo(bb.endX, y);
        }
        ctx.stroke();
      };

      if (this.labelProps.unit === "mm") {
        const minorStep = this.getGridStep();
        drawLines(minorStep, "rgba(100, 100, 255, 0.12)", 1);
        drawLines(minorStep * 10, "rgba(100, 100, 255, 0.3)", 1.5);
      } else {
        drawLines(this.getGridStep() * 5, "rgba(100, 100, 255, 0.25)", 1);
      }
    }

    // Draw dead zones beyond the printhead, the printable part is centered
    if (this.printheadSize > 0) {
      const isVertical = this.labelProps.printDirection === "top";
      const dim = isVertical ? this.width : this.height;

      if (dim !== undefined && dim > this.printheadSize) {
        const cw = this.width ?? 1;
        const ch = this.height ?? 1;
        const excess = dim - this.printheadSize;
        const deadStart = Math.floor(excess / 2);
        const deadEnd = excess - deadStart;

        const zones: DeadZone[] = isVertical
          ? [
              { x: 0, y: 0, w: deadStart, h: ch, borderX: deadStart },
              { x: cw - deadEnd, y: 0, w: deadEnd, h: ch, borderX: cw - deadEnd },
            ]
          : [
              { x: 0, y: 0, w: cw, h: deadStart, borderY: deadStart },
              { x: 0, y: ch - deadEnd, w: cw, h: deadEnd, borderY: ch - deadEnd },
            ];

        zones.forEach((zone) => this.renderDeadZone(ctx, zone));
      }
    }

    // Draw input areas as green hatched zones
    (this.labelProps.inputAreas ?? []).forEach((area) => this.renderInputArea(ctx, area));

    ctx.restore();
  }

  private renderDeadZone(ctx: CanvasRenderingContext2D, zone: DeadZone) {
    this.renderHatchedZone(ctx, zone, this.DEAD_ZONE_COLOR);

    ctx.setLineDash([]);
    ctx.strokeStyle = this.DEAD_ZONE_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (zone.borderX !== undefined) {
      ctx.moveTo(zone.borderX - 0.5, zone.y);
      ctx.lineTo(zone.borderX - 0.5, zone.y + zone.h);
    } else if (zone.borderY !== undefined) {
      ctx.moveTo(zone.x, zone.borderY - 0.5);
      ctx.lineTo(zone.x + zone.w, zone.borderY - 0.5);
    }
    ctx.stroke();
  }

  /** Draw hatched rect zone (dead zones, input areas) */
  private renderHatchedZone(ctx: CanvasRenderingContext2D, zone: DeadZone, color: string) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(zone.x, zone.y, zone.w, zone.h);
    ctx.clip();
    ctx.setLineDash([]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -zone.h; i <= zone.w; i += this.ZONE_HATCHING_STEP) {
      ctx.moveTo(zone.x + i, zone.y);
      ctx.lineTo(zone.x + i + zone.h, zone.y + zone.h);
    }
    ctx.stroke();
    ctx.restore();
  }

  private renderInputArea(ctx: CanvasRenderingContext2D, area: InputArea) {
    const dpmm = this.labelProps.dpmm;
    const zone: DeadZone = {
      x: LabelPropsUtils.unitToPx(area.x, "mm", dpmm),
      y: LabelPropsUtils.unitToPx(area.y, "mm", dpmm),
      w: LabelPropsUtils.unitToPx(area.w, "mm", dpmm),
      h: LabelPropsUtils.unitToPx(area.h, "mm", dpmm),
    };

    this.renderHatchedZone(ctx, zone, this.INPUT_AREA_COLOR);

    ctx.setLineDash([]);
    ctx.strokeStyle = this.INPUT_AREA_COLOR;
    ctx.lineWidth = 1;
    ctx.strokeRect(zone.x + 0.5, zone.y + 0.5, zone.w - 1, zone.h - 1);
  }

  override _renderObjects(
    ctx: CanvasRenderingContext2D,
    objects: fabric.FabricObject[],
  ) {
    super._renderObjects(ctx, objects);

    if (!this.highlightMirror || this.getActiveObjects().length > 1) {
      return;
    }

    const activeObject = this.getActiveObject();

    objects.forEach((obj) => {
      const infos = this.getMirroredObjectCoords(obj);
      if (infos.length === 0) {
        return;
      }

      const origCenter = obj.getPointByOrigin("center", "center");
      const isSelected = activeObject === obj;
      const bbox = isSelected ? obj.getBoundingRect() : null;

      infos.forEach((info) => {
        // Re-render the live object via canvas transform (no async cloning per frame)
        // in muted gray so users see the exact mirrored output while editing.
        ctx.save();
        ctx.globalAlpha *= this.MIRROR_GHOST_ALPHA;
        ctx.filter = "grayscale(100%)";
        ctx.translate(info.pos.x, info.pos.y);
        if (info.flip) {
          ctx.rotate(Math.PI);
        }
        ctx.translate(-origCenter.x, -origCenter.y);
        obj.render(ctx);
        ctx.restore();

        // Only highlight the mirrored bounding box while its source object is selected.
        if (isSelected && bbox) {
          ctx.save();
          ctx.fillStyle = this.MIRROR_GHOST_BOX_FILL;
          ctx.strokeStyle = this.MIRROR_GHOST_COLOR;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 3]);
          ctx.fillRect(
            info.pos.x - bbox.width / 2,
            info.pos.y - bbox.height / 2,
            bbox.width,
            bbox.height,
          );
          ctx.strokeRect(
            info.pos.x - bbox.width / 2,
            info.pos.y - bbox.height / 2,
            bbox.width,
            bbox.height,
          );
          ctx.restore();
        }
      });
    });
  }

  /**
   * Return new object positions (origin is center) if object needs mirroring
   **/
  getMirroredObjectCoords(obj: fabric.FabricObject): MirrorInfo[] {
    const fold = this.getFoldInfo();
    const result: MirrorInfo[] = [];

    if (
      fold.axis === "none" ||
      !(this.labelProps.mirror === "flip" || this.labelProps.mirror === "copy")
    ) {
      return result;
    }

    const bounds = this.getLabelBounds();

    if (fold.axis === "vertical") {
      if (this.labelProps.mirror === "copy") {
        fold.points.forEach((x) => {
          const pos = obj.getPointByOrigin("center", "center");
          pos.setX(x + (pos.x - bounds.startX));
          result.push({ pos, flip: false });
        });
      } else if (
        this.labelProps.mirror === "flip" &&
        fold.points.length === 1
      ) {
        // Half split only supported
        const axisX = fold.points[0];
        const pos = obj.getPointByOrigin("center", "center");
        pos.setX(axisX + (axisX - pos.x));
        pos.setY(bounds.startY + bounds.endY - pos.y);
        result.push({ pos, flip: true });
      }
    } else if (fold.axis === "horizontal") {
      if (this.labelProps.mirror === "copy") {
        fold.points.forEach((y) => {
          const pos = obj.getPointByOrigin("center", "center");
          pos.setY(y + (pos.y - bounds.startY));
          result.push({ pos, flip: false });
        });
      } else if (
        this.labelProps.mirror === "flip" &&
        fold.points.length === 1
      ) {
        // Half split only supported
        const axisY = fold.points[0];
        const pos = obj.getPointByOrigin("center", "center");
        pos.setY(axisY + (axisY - pos.y));
        pos.setX(bounds.startX + bounds.endX - pos.x);
        result.push({ pos, flip: true });
      }
    }

    return result;
  }

  /** Clone mirrored objects and add them to canvas */
  async createMirroredObjects() {
    const objects = this.getObjects();
    for (const obj of objects) {
      const infos = this.getMirroredObjectCoords(obj);

      for (const info of infos) {
        const newObj = await obj.clone();
        newObj.setPositionByOrigin(info.pos, "center", "center");
        if (info.flip) {
          newObj.centeredRotation = true;
          newObj.rotate((newObj.angle + 180) % 360);
        }
        this.add(newObj);
      }
    }
  }

  /**
   * Snap the object's top-left corner to whole pixels (avoids half-pixel blur after centering).
   * Text is skipped: its glyphs can't sit on exact pixels anyway, and it should stay truly centered.
   */
  private snapToPixel(object: fabric.FabricObject): void {
    if (object instanceof fabric.FabricText) return;
    const pos = object.getPointByOrigin("left", "top");
    object.setPositionByOrigin(new fabric.Point(Math.round(pos.x), Math.round(pos.y)), "left", "top");
    object.setCoords();
  }

  override _centerObject(object: fabric.FabricObject, center: fabric.Point): void {
    super._centerObject(object, center);
    this.snapToPixel(object);
  }

  /** Centers object horizontally in the canvas or label part */
  override centerObjectH(object: fabric.FabricObject): void {
    if ((this.labelProps.split ?? "none") !== "none") {
      const pos = object.getPointByOrigin("center", "center");
      const bounds = this.getLabelBounds();
      const fold = this.getFoldInfo();
      let centerX = bounds.startX + bounds.width / 2;

      if (fold.axis !== "horizontal") {
        fold.segments.forEach((seg) => {
          if (pos.x >= seg.start && pos.x <= seg.end) {
            centerX = seg.start + (seg.end - seg.start) / 2;
          }
        });
      }
      pos.setX(centerX);

      object.setPositionByOrigin(pos, "center", "center");
      this.snapToPixel(object);
      return;
    }

    super.centerObjectH(object);
  }

  /** Centers object vertically in the canvas or label part */
  override centerObjectV(object: fabric.FabricObject): void {
    if ((this.labelProps.split ?? "none") !== "none") {
      const pos = object.getPointByOrigin("center", "center");
      const bounds = this.getLabelBounds();
      const fold = this.getFoldInfo();
      let centerY = bounds.startY + bounds.height / 2;

      if (fold.axis !== "vertical") {
        fold.segments.forEach((seg) => {
          if (pos.y >= seg.start && pos.y <= seg.end) {
            centerY = seg.start + (seg.end - seg.start) / 2;
          }
        });
      }

      pos.setY(centerY);
      object.setPositionByOrigin(pos, "center", "center");
      this.snapToPixel(object);
      return;
    }

    super.centerObjectV(object);
  }
}
