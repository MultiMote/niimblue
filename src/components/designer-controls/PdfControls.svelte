<script lang="ts">
  import * as fabric from "fabric";
  import { PdfImage } from "$/fabric-object/pdf";
  import type { CustomCanvas } from "$/fabric-object/custom_canvas";
  import MdIcon from "$/components/basic/MdIcon.svelte";
  import { Toasts } from "$/utils/toasts";

  interface Props {
    canvas: CustomCanvas | undefined;
    selectedObject: fabric.FabricObject | undefined;
    selectedCount: number;
    editRevision: number;
    valueUpdated: () => void;
  }

  let { canvas, selectedObject, selectedCount, editRevision, valueUpdated }: Props = $props();
  let loading = $state(false);

  const activePdf = $derived.by(() => {
    void editRevision;
    if (!canvas) {
      return undefined;
    }

    if (selectedObject instanceof PdfImage && selectedObject.hasPdfDocument() && selectedCount === 1) {
      return selectedObject;
    }

    const pdfObjects = canvas
      .getObjects()
      .filter((obj): obj is PdfImage => obj instanceof PdfImage && obj.hasPdfDocument());
    return pdfObjects.length === 1 ? pdfObjects[0] : undefined;
  });

  const page = $derived.by(() => {
    void editRevision;
    return activePdf?.getPdfPage() ?? 0;
  });

  const pageCount = $derived.by(() => {
    void editRevision;
    return activePdf?.getPdfPageCount() ?? 0;
  });

  const switchPage = async (delta: number) => {
    if (!activePdf || loading) {
      return;
    }

    const nextPage = page + delta;

    if (nextPage < 0 || nextPage >= pageCount) {
      return;
    }

    loading = true;

    try {
      if (await activePdf.setPdfPage(nextPage)) {
        valueUpdated();
      }
    } catch (e) {
      Toasts.error(e);
    } finally {
      loading = false;
    }
  };
</script>

{#if activePdf}
  <div class="btn-group btn-group-sm me-1" role="group">
    <button class="btn btn-secondary" disabled={loading || page <= 0} onclick={() => switchPage(-1)}>
      <MdIcon icon="chevron_left" />
    </button>
    <span class="btn btn-sm btn-secondary disabled pdf-page-indicator">
      {#if loading}
        <MdIcon icon="hourglass_top" />
      {:else}
        {page + 1} / {pageCount}
      {/if}
    </span>
    <button class="btn btn-secondary" disabled={loading || page >= pageCount - 1} onclick={() => switchPage(1)}>
      <MdIcon icon="chevron_right" />
    </button>
  </div>
{/if}
