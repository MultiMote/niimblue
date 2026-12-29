<script lang="ts">
  import type { LabelProps } from "$/types";
  import { FileUtils } from "$/utils/file_utils";
  import { PdfImage } from "$/fabric-object/pdf";
  import MdIcon from "$/components/basic/MdIcon.svelte";
  import { Toasts } from "$/utils/toasts";
  import { tr } from "$/utils/i18n";

  interface Props {
    labelProps: LabelProps;
    onImageReady: (img: PdfImage) => void;
  }

  let { labelProps, onImageReady }: Props = $props();
  let importState = $state<"idle" | "processing" | "error">("idle");

  const onImportClicked = async () => {
    const files = await FileUtils.pickFileAsync("pdf", false);
    const file = files[0];

    importState = "processing";

    try {
      const pdfImage = await PdfImage.fromPdfFile(file, labelProps);
      onImageReady(pdfImage);
      importState = "idle";
    } catch (e) {
      importState = "error";
      Toasts.error(e);
    }
  };
</script>

<button class="btn btn-sm" onclick={onImportClicked}>
  <MdIcon icon="picture_as_pdf" />

  {$tr("editor.import.pdf")}

  {#if importState === "processing"}
    <MdIcon icon="hourglass_top" />
  {:else if importState === "error"}
    <MdIcon icon="warning" class="text-warning" />
  {/if}
</button>
