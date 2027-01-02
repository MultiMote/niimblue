<script lang="ts">
  import {
    LabelPropsSchema,
    type InputArea,
    type LabelProps,
    type LabelShape,
    type LabelSplit,
    type LabelUnit,
    type MirrorType,
    type PreviewPropsOffset,
    type TailPosition,
  } from "$/types";
  import { labelPresets, printerInfo, printerMeta, rfidInfo } from "$/stores/app";
  import { tr, type TranslationKey } from "$/utils/i18n";
  import { DEFAULT_LABEL_PRESETS, DPI_DPMM } from "$/defaults";
  import type { StandardLabelTemplate } from "$/standard_labels";
  import LabelPreviewSvg from "$/components/designer-controls/LabelPreviewSvg.svelte";
  import LabelTemplatePicker from "$/components/designer-controls/LabelTemplatePicker.svelte";
  import { LabelPropsUtils } from "$/utils/label_props_utils";
  import { onMount, tick } from "svelte";
  import { LocalStoragePersistence } from "$/utils/persistence";
  import { LabelType, type PrintDirection } from "@mmote/niimbluelib";
  import MdIcon from "$/components/basic/MdIcon.svelte";
  import { Toasts } from "$/utils/toasts";
  import { FileUtils } from "$/utils/file_utils";
  import DpiSelector from "$/components/designer-controls/DpiSelector.svelte";
  import { z } from "zod";
  import AppModal from "$/components/basic/AppModal.svelte";
  import { appConfirm } from "$/stores/confirm";

  interface Props {
    labelProps: LabelProps;
    onChange: (newProps: LabelProps) => void;
    onClose?: () => void;
  }

  let { labelProps, onChange, onClose }: Props = $props();

  let labelPxSize = $derived(LabelPropsUtils.sizeToPx(labelProps));

  const tailPositions: TailPosition[] = ["right", "bottom", "left", "top"];
  const printDirections: PrintDirection[] = ["left", "top"];
  const labelShapes: LabelShape[] = ["rect", "rounded_rect", "circle"];
  const labelSplits: LabelSplit[] = ["none", "vertical", "horizontal"];
  const mirrorTypes: MirrorType[] = ["none", "flip", "copy"];

  let selectedPresetIndex = $state<number>(-1);
  let selectedTemplateLabel = $state<string>("");
  let templatePickerOpen = $state<boolean>(false);

  let title = $state<string>("");
  let barcode = $state<string>("");
  let labelType = $state<LabelType | undefined>();
  let prevUnit: LabelUnit = "mm";
  let unit = $state<LabelUnit>("mm");
  let dpmm = $state<number>(DPI_DPMM[203]);
  let width = $state<number>(0);
  let height = $state<number>(0);
  let printDirection = $state<PrintDirection>("left");
  let shape = $state<LabelShape>("rect");
  let split = $state<LabelSplit>("none");
  let splitParts = $state<number>(2);
  let tailLength = $state<number>(0);
  let tailPos = $state<TailPosition>("right");
  let mirror = $state<MirrorType>("none");
  let offset = $state<PreviewPropsOffset>({ x: 0, y: 0, offsetType: "inner" });
  let inputAreas = $state<InputArea[]>([]);
  let hasPresetOffset = $state<boolean>(false);
  let modalRef: AppModal;

  let warnings = $derived.by<string[]>(() => {
    let lines: string[] = [];

    const printWidth = labelProps.printDirection == "left" ? labelPxSize.height : labelPxSize.width;

    let headSize = $printerInfo.printheadWidth ?? -1;

    if (headSize > 0) {
      if (printWidth > headSize) {
        lines.push($tr("params.label.warning.width") + ` ${printWidth} > ${headSize}`);
      }
    }

    if ($printerMeta?.printDirection !== undefined && $printerMeta?.printDirection !== labelProps.printDirection) {
      let text = $tr("params.label.warning.direction") + " ";
      if ($printerMeta.printDirection == "left") {
        text += $tr("params.label.direction.left");
      } else {
        text += $tr("params.label.direction.top");
      }
      lines.push(text);
    }

    return lines;
  });

  const onApply = () => {
    onChange(makeLabelProps());
  };

  /** Apply common geometry/split/tail fields shared by saved presets and standard templates. */
  const applyPresetFields = (tpl: Omit<LabelProps, "dpmm" | "unit" | "inputAreas"> & { inputAreas?: InputArea[] }) => {
    printDirection = tpl.printDirection;
    width = tpl.width;
    height = tpl.height;
    title = tpl.title ?? "";
    barcode = tpl.barcode ?? "";
    labelType = tpl.labelType;
    shape = tpl.shape ?? "rect";
    split = tpl.split ?? "none";
    splitParts = tpl.splitParts ?? 2;
    tailPos = tpl.tailPos ?? "right";
    tailLength = tpl.tailLength ?? 0;
    mirror = tpl.mirror ?? "none";
    hasPresetOffset = tpl.offset !== undefined;
    offset = tpl.offset !== undefined ? { ...tpl.offset } : getFallbackOffset();
    inputAreas = [...(tpl.inputAreas ?? [])];
  };

  const onLabelPresetSelected = (index: number) => {
    const preset = $labelPresets[index];
    if (preset === undefined) return;
    selectedPresetIndex = index;
    selectedTemplateLabel = preset.title || `${preset.width}×${preset.height}${preset.unit}`;
    dpmm = preset.dpmm;
    prevUnit = preset.unit;
    unit = preset.unit;
    applyPresetFields(preset);
  };

  const onStandardTemplateSelected = (tpl: StandardLabelTemplate) => {
    // Keep the user's current `dpmm` so each standard mm size works for both 203 and 300 dpi printers.
    selectedPresetIndex = -1;
    selectedTemplateLabel = tpl.title;
    prevUnit = "mm";
    unit = "mm";
    applyPresetFields(tpl);
  };

  const applyAndClose = () => {
    onApply();
    modalRef.hide();
  };

  const onLabelPresetDelete = (idx: number) => {
    labelPresets.update((presets) => {
      const result = [...presets];
      result.splice(idx, 1);
      return result;
    });

    if (selectedPresetIndex === idx) {
      selectedPresetIndex = -1;
      selectedTemplateLabel = "";
    } else if (selectedPresetIndex > idx) {
      selectedPresetIndex--;
    }
  };

  const getFallbackOffset = (): PreviewPropsOffset => {
    try {
      const savedOffset = LocalStoragePersistence.loadSavedPreviewProps()?.offset;
      if (savedOffset !== undefined) {
        return { ...savedOffset };
      }
    } catch (e) {
      console.warn("Preview offset load error:", e);
    }

    return { x: 0, y: 0, offsetType: "inner" };
  };

  const onOffsetChange = () => {
    hasPresetOffset = true;
  };

  const onInputAreaAdd = () => {
    inputAreas.push({ x: 1, y: 1, w: 10, h: 10 });
  };

  const onInputAreaDelete = (idx: number) => {
    inputAreas.splice(idx, 1);
  };

  const makeLabelProps = (): LabelProps => ({
    dpmm,
    printDirection,
    unit,
    width,
    height,
    title,
    shape,
    split,
    splitParts,
    tailPos,
    tailLength,
    mirror,
    barcode,
    labelType,
    offset: hasPresetOffset ? { ...offset } : undefined,
    inputAreas: [...inputAreas],
  });

  const onLabelPresetExport = (idx: number) => {
    try {
      FileUtils.saveLabelPresetAsJson($labelPresets[idx]);
    } catch (e) {
      Toasts.zodErrors(e, "Preset save error:");
    }
  };

  const onLabelPresetAdd = () => {
    try {
      labelPresets.update((presets) => [...presets, makeLabelProps()]);
    } catch (e) {
      Toasts.zodErrors(e, "Presets save error:");
    }
  };

  const onLabelPresetReplace = async () => {
    if (selectedPresetIndex === -1) {
      return;
    }

    const confirmResult = await appConfirm({
      title: $tr("editor.warning.save"),
      buttons: ["yes", "no"],
    });

    if (confirmResult !== "yes") {
      return;
    }

    try {
      labelPresets.update((presets) => {
        const newPresets = [...presets];
        newPresets[selectedPresetIndex] = makeLabelProps();
        return newPresets;
      });
    } catch (e) {
      Toasts.zodErrors(e, "Presets save error:");
    }
  };

  const onFlip = () => {
    let widthTmp = width;
    width = height;
    height = widthTmp;
    printDirection = printDirection === "top" ? "left" : "top";
  };

  const onUnitChange = () => {
    if (prevUnit === "mm" && unit === "px") {
      width = Math.floor(width * dpmm);
      height = Math.floor(height * dpmm);
      tailLength = Math.floor(tailLength * dpmm);
    } else if (prevUnit === "px" && unit === "mm") {
      width = Math.floor(width / dpmm);
      height = Math.floor(height / dpmm);
      tailLength = Math.floor(tailLength / dpmm);
    }
    prevUnit = unit;
  };

  const fillWithCurrentParams = () => {
    prevUnit = labelProps.unit;
    unit = labelProps.unit;
    dpmm = labelProps.dpmm;
    width = labelProps.width;
    height = labelProps.height;
    printDirection = labelProps.printDirection;
    shape = labelProps.shape ?? "rect";
    split = labelProps.split ?? "none";
    splitParts = labelProps.splitParts ?? 2;
    tailPos = labelProps.tailPos ?? "right";
    tailLength = labelProps.tailLength ?? 0;
    mirror = labelProps.mirror ?? "none";
    hasPresetOffset = labelProps.offset !== undefined;
    offset = labelProps.offset !== undefined ? { ...labelProps.offset } : getFallbackOffset();
    inputAreas = [...labelProps.inputAreas];
    barcode = labelProps.barcode ?? "";
    title = labelProps.title ?? "";
    labelType = labelProps.labelType;
  };

  const onImportClicked = async () => {
    try {
      const contents = await FileUtils.pickAndReadSingleTextFile("json");
      const rawData = JSON.parse(contents);
      const imported = FileUtils.parseSingleOrList(rawData, LabelPropsSchema);
      const items = imported.kind === "single" ? [imported.item] : imported.items;

      if (items.length === 0) {
        return;
      }

      labelPresets.update((presets) => [...presets, ...items]);
      selectedPresetIndex = -1;
    } catch (e) {
      if (e instanceof z.ZodError) {
        Toasts.zodErrors(e, "Presets load error:");
      } else {
        Toasts.error(e);
      }
    }
  };

  const onExportClicked = () => {
    try {
      FileUtils.saveLabelPresetsAsJson($labelPresets);
    } catch (e) {
      Toasts.zodErrors(e, "Presets save error:");
    }
  };

  const insertCurrentBarcode = () => {
    barcode = $rfidInfo.labelRfidInfo?.barCode ?? "";
  };

  const labelTypeTranslationKey = (labelType: string) => `preview.label_type.${labelType}` as TranslationKey;

  onMount(() => {
    const defaultPreset: LabelProps = DEFAULT_LABEL_PRESETS[0];
    prevUnit = defaultPreset.unit;
    unit = defaultPreset.unit;
    applyPresetFields(defaultPreset);

    tick().then(() => fillWithCurrentParams());
  });

  $effect(() => {
    if (shape === "circle" && split !== "none") split = "none";
  });

  $effect(() => {
    if (split === "none" || tailLength < 0) tailLength = 0;
  });

  $effect(() => {
    if (mirror === "flip" && splitParts !== 2) mirror = "copy";
  });
</script>

<AppModal title={$tr("params.label.menu_title")} {onClose} bind:this={modalRef} size="lg">
  <div class="d-flex flex-wrap gap-1 mb-2">
    <button class="btn btn-sm btn-outline-secondary" onclick={onImportClicked}>
      <MdIcon icon="data_object" />
      {$tr("params.label.import")}
    </button>
    <button class="btn btn-sm btn-outline-secondary" onclick={onExportClicked}>
      <MdIcon icon="data_object" />
      {$tr("params.label.export_all")}
    </button>
    <button
      type="button"
      class="btn btn-sm {templatePickerOpen ? 'btn-primary' : 'btn-outline-secondary'}"
      onclick={() => (templatePickerOpen = !templatePickerOpen)}
      aria-expanded={templatePickerOpen}>
      <MdIcon icon="view_module" />
      {$tr("params.label.load_template")}
    </button>
    {#if selectedPresetIndex !== -1}
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary"
        onclick={() => onLabelPresetExport(selectedPresetIndex)}
        title={$tr("params.label.export")}>
        <MdIcon icon="download" />
      </button>
      <button
        type="button"
        class="btn btn-sm btn-outline-danger"
        onclick={() => onLabelPresetDelete(selectedPresetIndex)}
        title={$tr("params.label.delete")}>
        <MdIcon icon="delete" />
      </button>
    {/if}
  </div>

  <LabelTemplatePicker
    bind:open={templatePickerOpen}
    presets={$labelPresets}
    {selectedPresetIndex}
    selectedLabel={selectedTemplateLabel}
    onPresetSelected={onLabelPresetSelected}
    onStandardSelected={onStandardTemplateSelected} />

  <div class="label-preview border rounded d-flex justify-content-center align-items-center p-2 mb-1">
    <LabelPreviewSvg
      {width}
      {height}
      {printDirection}
      {shape}
      {split}
      {splitParts}
      {tailPos}
      {tailLength}
      caption={title?.trim() || `${width}×${height}${unit}`} />
  </div>

  <div class="mb-2 text-secondary small">
    {$tr("params.label.current")}
    {labelProps.width}x{labelProps.height}
    {$tr(`params.label.${labelProps.unit}`)}
    {#if labelProps.unit !== "px"}
      ({labelPxSize.width}x{labelPxSize.height} {$tr("params.label.px")})
    {/if}
  </div>

  {#each warnings as line (line)}
    <div class="mb-1 text-warning">{line}</div>
  {/each}

  <div class="input-group reflow title-barcode-input-row flex-nowrap input-group-sm mb-2">
    <span class="input-group-text">{$tr("params.label.label_title")}</span>
    <input class="form-control" type="text" bind:value={title} />
    <span class="input-group-text">{$tr("params.label.barcode")}</span>
    <input class="form-control" type="text" bind:value={barcode} />
    {#if $rfidInfo.labelRfidInfo?.barCode}
      <button class="btn btn-outline-secondary" onclick={insertCurrentBarcode} title={$tr("params.label.barcode.insert")}>
        <MdIcon icon="scanner" />
      </button>
    {/if}
  </div>

  <div class="input-group flex-nowrap input-group-sm mb-2">
    <span class="input-group-text">{$tr("params.label.size")}</span>
    <input class="form-control" type="number" min="1" step={unit === "px" ? 8 : 1} bind:value={width} />
    <button class="btn btn-sm btn-secondary" onclick={onFlip}><MdIcon icon="swap_horiz" /></button>
    <input class="form-control" type="number" min="1" step={unit === "px" ? 8 : 1} bind:value={height} />
    <select class="form-select" bind:value={unit} onchange={onUnitChange}>
      <option value="mm"> {$tr("params.label.mm")}</option>
      <option value="px"> {$tr("params.label.px")}</option>
    </select>
  </div>

  {#if unit !== "px"}
    <DpiSelector bind:value={dpmm} />
  {/if}

  <div class="input-group flex-nowrap input-group-sm print-dir-switch mb-2" role="group">
    <span class="input-group-text w-100">{$tr("params.label.direction")}</span>
    {#each printDirections as v (v)}
      <input
        type="radio"
        class="btn-check"
        name="print-dir"
        id="print-dir-{v}"
        autocomplete="off"
        bind:group={printDirection}
        value={v} />
      <label class="btn btn-outline-secondary px-3" for="print-dir-{v}">
        <div class="svg-icon"></div>
      </label>
    {/each}
  </div>

  <div class="input-group flex-nowrap input-group-sm label-shape-switch mb-2" role="group">
    <span class="input-group-text w-100">{$tr("params.label.shape")}</span>
    {#each labelShapes as v (v)}
      <input
        type="radio"
        class="btn-check"
        name="label-shape"
        id="label-shape-{v}"
        autocomplete="off"
        bind:group={shape}
        value={v} />
      <label class="btn btn-outline-secondary px-3" for="label-shape-{v}">
        <div class="svg-icon"></div>
      </label>
    {/each}
  </div>

  {#if shape !== "circle"}
    <div class="input-group flex-nowrap input-group-sm label-split-switch mb-2" role="group">
      <span class="input-group-text w-100">{$tr("params.label.split")}</span>
      {#each labelSplits as v (v)}
        <input
          type="radio"
          class="btn-check"
          name="label-split"
          id="label-split-{v}"
          autocomplete="off"
          bind:group={split}
          value={v} />
        <label class="btn btn-outline-secondary px-3" for="label-split-{v}">
          <div class="svg-icon"></div>
        </label>
      {/each}
    </div>

    {#if split !== "none"}
      <div class="input-group flex-nowrap input-group-sm mb-2">
        <span class="input-group-text">{$tr("params.label.split.count")}</span>
        <input class="form-control" type="number" min="1" bind:value={splitParts} />
      </div>
    {/if}
  {/if}

  {#if split !== "none"}
    <div class="input-group flex-nowrap input-group-sm mirror-switch mb-2" role="group">
      <span class="input-group-text w-100">{$tr("params.label.mirror")}</span>
      {#each mirrorTypes as v (v)}
        <input
          type="radio"
          class="btn-check"
          name="mirror"
          id="mirror-{v}"
          autocomplete="off"
          bind:group={mirror}
          value={v} />
        <label class="btn btn-outline-secondary px-3" for="mirror-{v}">
          <div class="svg-icon"></div>
        </label>
      {/each}
    </div>

    <div class="input-group flex-nowrap input-group-sm mb-2">
      <span class="input-group-text">{$tr("params.label.tail.length")}</span>
      <input class="form-control" type="number" min="0" bind:value={tailLength} />
      <span class="input-group-text">
        {#if unit === "mm"}{$tr("params.label.mm")}{/if}
        {#if unit === "px"}{$tr("params.label.px")}{/if}
      </span>
    </div>

    {#if tailLength > 0}
      <div class="input-group flex-nowrap input-group-sm tail-pos-switch mb-2" role="group">
        <span class="input-group-text w-100">{$tr("params.label.tail.position")}</span>
        {#each tailPositions as v (v)}
          <input
            type="radio"
            class="btn-check"
            name="tail-pos"
            id="tail-{v}"
            autocomplete="off"
            bind:group={tailPos}
            value={v} />
          <label class="btn btn-outline-secondary px-3" for="tail-{v}">
            <div class="svg-icon"></div>
          </label>
        {/each}
      </div>
    {/if}
  {/if}

  <div class="input-group reflow offset-input-row input-group-sm mb-2">
    <span class="input-group-text">{$tr("preview.offset")}</span>
    <span class="input-group-text"><MdIcon icon="unfold_more" class="r-90" /></span>
    <input class="form-control" type="number" bind:value={offset.x} onchange={onOffsetChange} />
    <span class="input-group-text"><MdIcon icon="unfold_more" /></span>
    <input class="form-control" type="number" bind:value={offset.y} onchange={onOffsetChange} />
    <span class="input-group-text">{$tr("params.label.px")}</span>
    <select class="form-select" bind:value={offset.offsetType} onchange={onOffsetChange}>
      <option value="inner">{$tr("preview.offset.inner")}</option>
      <option value="outer">{$tr("preview.offset.outer")}</option>
    </select>
  </div>

  <div class="input-group input-group-sm mb-2">
    <span class="input-group-text">{$tr("params.label.input_areas")}</span>
    <button class="btn btn-sm btn-outline-secondary" onclick={onInputAreaAdd}>
      <MdIcon icon="add" />
      {$tr("params.label.input_areas.add")}
    </button>
  </div>

  {#each inputAreas as area, idx (idx)}
    <div class="input-group reflow area-input-row input-group-sm mb-2">
      <span class="input-group-text">X</span>
      <input class="form-control" type="number" min="0" step="0.1" bind:value={area.x} />
      <span class="input-group-text">Y</span>
      <input class="form-control" type="number" min="0" step="0.1" bind:value={area.y} />
      <span class="input-group-text">W</span>
      <input class="form-control" type="number" min="0" step="0.1" bind:value={area.w} />
      <span class="input-group-text">H</span>
      <input class="form-control" type="number" min="0" step="0.1" bind:value={area.h} />
      <span class="input-group-text">{$tr("params.label.mm")}</span>
      <button class="btn btn-sm btn-outline-secondary" onclick={() => onInputAreaDelete(idx)}>
        <MdIcon icon="delete" />
      </button>
    </div>
  {/each}

  <div class="input-group input-group-sm">
    <span class="input-group-text">{$tr("preview.label_type")}</span>
    <select class="form-select" bind:value={labelType}>
      <option value={undefined}></option>
      {#each Object.values(LabelType) as lt (lt)}
        {#if typeof lt !== "string" && lt !== LabelType.Invalid}
          <option value={lt}>
            {$tr(labelTypeTranslationKey(LabelType[lt]))}
          </option>
        {/if}
      {/each}
    </select>
  </div>

  {#snippet footer()}
    <button class="btn btn-sm btn-secondary" onclick={onLabelPresetAdd}>
      {$tr("params.label.save_template")}
    </button>
    {#if selectedPresetIndex !== -1}
      <button class="btn btn-sm btn-secondary" onclick={onLabelPresetReplace}>
        {$tr("params.saved_labels.save.browser.replace")}
      </button>
    {/if}
    <button class="btn btn-sm btn-primary" onclick={applyAndClose}>{$tr("params.label.apply")}</button>
  {/snippet}
</AppModal>

<style>
  .label-preview {
    min-height: 104px;
  }

  .svg-icon {
    height: 1.5em;
    width: 1.5em;
    background-size: cover;
  }

  /* Break compact input rows on mobile. */
  @media (max-width: 576px) {
    .input-group.reflow {
      display: grid;
      gap: 0.1rem;

      /* Disable attach */
      > :global(*) {
        width: auto;
        min-width: 0;
        margin-left: 0 !important;
        border-radius: var(--bs-border-radius-sm) !important;
      }
    }

    .offset-input-row {
      grid-template-columns: auto auto minmax(0, 1fr) auto minmax(0, 1fr) auto;

      > .form-select {
        grid-column: 1 / -1;
      }
    }


    .area-input-row {
      grid-template-columns: auto minmax(0, 1fr) auto minmax(0, 1fr);

      > .btn {
        grid-column: 2 / -1;
        justify-self: end;
      }
    }


    .title-barcode-input-row {
      grid-template-columns: auto minmax(0, 1fr) auto;

      > input:first-of-type {
        grid-column: 2 / -1;
      }
    }

  }

  .tail-pos-switch .svg-icon {
    background-image: url("../assets/tail-pos.svg");
  }
  .tail-pos-switch label[for="tail-right"] .svg-icon {
    transform: rotate(0deg);
  }
  .tail-pos-switch label[for="tail-bottom"] .svg-icon {
    transform: rotate(90deg);
  }
  .tail-pos-switch label[for="tail-left"] .svg-icon {
    transform: rotate(180deg);
  }
  .tail-pos-switch label[for="tail-top"] .svg-icon {
    transform: rotate(270deg);
  }
  .print-dir-switch .svg-icon {
    background-image: url("../assets/print-dir.svg");
  }
  .print-dir-switch label[for="print-dir-top"] .svg-icon {
    transform: rotate(90deg);
  }

  .label-shape-switch label[for="label-shape-rect"] .svg-icon {
    background-image: url("../assets/shape-rect.svg");
  }
  .label-shape-switch label[for="label-shape-rounded_rect"] .svg-icon {
    background-image: url("../assets/shape-rrect.svg");
  }
  .label-shape-switch label[for="label-shape-circle"] .svg-icon {
    background-image: url("../assets/shape-circle.svg");
  }

  .label-split-switch label[for="label-split-none"] .svg-icon {
    background-image: url("../assets/shape-rrect.svg");
  }
  .label-split-switch label[for="label-split-vertical"] .svg-icon {
    background-image: url("../assets/split-vertical.svg");
    transform: rotate(90deg);
  }
  .label-split-switch label[for="label-split-horizontal"] .svg-icon {
    background-image: url("../assets/split-vertical.svg");
  }

  .mirror-switch label[for="mirror-none"] .svg-icon {
    background-image: url("../assets/mirror-none.svg");
  }
  .mirror-switch label[for="mirror-copy"] .svg-icon {
    background-image: url("../assets/mirror-copy.svg");
  }
  .mirror-switch label[for="mirror-flip"] .svg-icon {
    background-image: url("../assets/mirror-flip.svg");
  }
</style>
