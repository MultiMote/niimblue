<script lang="ts">
  import { DataMatrix, type DataMatrixEncoding } from "$/fabric-object/datamatrix";
  import { tr } from "$/utils/i18n";
  import MdIcon from "$/components/basic/MdIcon.svelte";

  interface Props {
    selectedDataMatrix: DataMatrix;
    editRevision: number;
    valueUpdated: () => void;
  }

  let { selectedDataMatrix, editRevision, valueUpdated }: Props = $props();
</script>

<input type="hidden" value={editRevision}>

<div class="input-group input-group-sm flex-nowrap">
  <span class="input-group-text" title={$tr("params.datamatrix.encoding")}>
    <MdIcon icon="code" />
  </span>
  <select
    class="form-select"
    value={selectedDataMatrix.encoding}
    disabled={selectedDataMatrix.gs1}
    onchange={(e) => {
      selectedDataMatrix?.set("encoding", (e.currentTarget.value as DataMatrixEncoding) ?? "utf-8");
      valueUpdated();
    }}>
    <option value="utf-8">UTF-8</option>
    <option value="iso-8859-1">ISO-8859-1</option>
  </select>
</div>

<button
  class="btn btn-sm {selectedDataMatrix.rectangular ? 'btn-secondary' : ''}"
  title={$tr("params.datamatrix.rectangular")}
  onclick={() => {
    selectedDataMatrix?.set("rectangular", !selectedDataMatrix.rectangular);
    valueUpdated();
  }}>
  <MdIcon icon="aspect_ratio" />
  {$tr("params.datamatrix.rectangular")}
</button>

<button
  class="btn btn-sm {selectedDataMatrix.eci ? 'btn-secondary' : ''}"
  title={$tr("params.datamatrix.eci")}
  disabled={selectedDataMatrix.gs1}
  onclick={() => {
    selectedDataMatrix?.set("eci", !selectedDataMatrix.eci);
    valueUpdated();
  }}>
  ECI
</button>

<button
  class="btn btn-sm {selectedDataMatrix.gs1 ? 'btn-secondary' : ''}"
  title={$tr("params.datamatrix.gs1")}
  onclick={() => {
    selectedDataMatrix?.set("gs1", !selectedDataMatrix.gs1);
    valueUpdated();
  }}>
  GS1
</button>

<textarea
  class="datamatrix-content form-control"
  value={selectedDataMatrix.text}
  oninput={(e) => {
    selectedDataMatrix?.set("text", e.currentTarget.value);
    valueUpdated();
  }}></textarea>

<style>
  .input-group {
    width: fit-content;
  }

  .datamatrix-content {
    height: 100px;
  }
</style>
