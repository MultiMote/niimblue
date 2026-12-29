import {
  encodeGs1ToMatrix,
  encodeMessage,
  type DataMatrixResult,
  type MessageEncoding,
} from "$/utils/datamatrix_encoder";
import * as fabric from "fabric";
import { OBJECT_DEFAULTS_DATAMATRIX } from "$/defaults";
import { CanvasUtils } from "$/utils/canvas_utils";

export type DataMatrixEncoding = MessageEncoding;

interface UniqueDataMatrixProps {
  text: string;
  rectangular: boolean;
  encoding: DataMatrixEncoding;
  eci: boolean;
  gs1: boolean;
}
export interface DataMatrixProps extends fabric.FabricObjectProps, UniqueDataMatrixProps {}
export interface SerializedDataMatrixProps extends fabric.SerializedObjectProps, UniqueDataMatrixProps {}
const DATAMATRIX_PROPS = ["text", "rectangular", "encoding", "eci", "gs1"] as const;

export class DataMatrix<
  Props extends fabric.TOptions<DataMatrixProps> = Partial<DataMatrixProps>,
  SProps extends SerializedDataMatrixProps = SerializedDataMatrixProps,
  EventSpec extends fabric.ObjectEvents = fabric.ObjectEvents,
>
  extends fabric.FabricObject<Props, SProps, EventSpec>
  implements DataMatrixProps
{
  static override readonly type = "DataMatrix";

  /**
   * DataMatrix content
   */
  declare text: string;

  /**
   * Prefer a rectangular symbol when the data fits
   */
  declare rectangular: boolean;

  /**
   * Character encoding
   */
  declare encoding: DataMatrixEncoding;

  /**
   * Add an ECI designator naming the encoding
   */
  declare eci: boolean;

  /**
   * Encode as GS1 DataMatrix (leading FNC1 + GS separators)
   */
  declare gs1: boolean;

  private moduleWidth: number = 0;
  private moduleHeight: number = 0;

  constructor(options?: Props) {
    super();
    Object.assign(this, OBJECT_DEFAULTS_DATAMATRIX);
    this.setOptions(options);
    this.lockScalingFlip = true;
    this.setControlsVisibility({
      ml: false,
      mt: false,
      mr: false,
      mb: false,
      tl: false,
      tr: false,
      bl: false,
    });
    this.snapAngle = 90;
  }

  override _set(key: string, value: any): this {
    super._set(key, value);
    if (key === "text" || key === "rectangular" || key === "encoding" || key === "eci" || key === "gs1") {
      this.dirty = true;
    }

    return this;
  }

  override _render(ctx: CanvasRenderingContext2D): void {
    if (!this.text) {
      CanvasUtils.renderError(ctx, this.width, this.height);
      super._render(ctx);
      return;
    }

    let result: DataMatrixResult;
    try {
      result = this.gs1
        ? encodeGs1ToMatrix(this.text, { rectangular: this.rectangular })
        : encodeMessage(this.text, {
            rectangular: this.rectangular,
            encoding: this.encoding,
            eci: this.eci,
          });
    } catch (e) {
      console.error(e);
      CanvasUtils.renderError(ctx, this.width, this.height);
      super._render(ctx);
      return;
    }

    this.moduleWidth = result.width;
    this.moduleHeight = result.height;

    const moduleSize = Math.floor(Math.min(this.width / result.width, this.height / result.height));
    const renderedWidth = moduleSize * result.width;
    const renderedHeight = moduleSize * result.height;

    if (moduleSize < 1 || renderedWidth > this.width || renderedHeight > this.height) {
      CanvasUtils.renderError(ctx, this.width, this.height);
      super._render(ctx);
      return;
    }

    const offsetX = Math.floor((this.width - renderedWidth) / 2);
    const offsetY = Math.floor((this.height - renderedHeight) / 2);

    ctx.save();
    ctx.translate(-this.width / 2 + offsetX, -this.height / 2 + offsetY); // make top-left origin
    ctx.translate(-0.5, -0.5); // blurry rendering fix
    ctx.fillStyle = typeof this.stroke === "string" ? this.stroke : "#000000";

    ctx.beginPath();
    for (let y = 0; y < result.height; y++) {
      const row = result.matrix[y];
      let runStart = -1;

      for (let x = 0; x <= result.width; x++) {
        const isDark = x < result.width && row[x] === 1;

        if (isDark && runStart === -1) {
          runStart = x;
        } else if (!isDark && runStart !== -1) {
          ctx.rect(runStart * moduleSize, y * moduleSize, (x - runStart) * moduleSize, moduleSize);
          runStart = -1;
        }
      }
    }
    ctx.fill();
    ctx.restore();

    super._render(ctx);
  }

  getModuleWidth(): number {
    return this.moduleWidth;
  }

  getModuleHeight(): number {
    return this.moduleHeight;
  }

  override toObject(propertiesToInclude: any[] = []) {
    return super.toObject([...DATAMATRIX_PROPS, ...propertiesToInclude]);
  }
}

fabric.classRegistry.setClass(DataMatrix, "DataMatrix");

export default DataMatrix;
