<script lang="ts">
  import type { LabelProps } from "$/types";
  import { STANDARD_LABEL_GROUPS, type StandardLabelTemplate } from "$/standard_labels";
  import { tr } from "$/utils/i18n";
  import MdIcon from "$/components/basic/MdIcon.svelte";
  import LabelPreviewSvg from "$/components/designer-controls/LabelPreviewSvg.svelte";

  interface Props {
    open?: boolean;
    presets: LabelProps[];
    selectedPresetIndex: number;
    selectedLabel?: string;
    onPresetSelected: (index: number) => void;
    onStandardSelected: (template: StandardLabelTemplate) => void;
  }

  let {
    open = $bindable(false),
    presets,
    selectedPresetIndex,
    selectedLabel = "",
    onPresetSelected,
    onStandardSelected,
  }: Props = $props();

  let activeCategory = $state<string>("all");
  let search = $state<string>("");

  const categories = $derived([
    { id: "all", label: "All" },
    ...(presets.length > 0 ? [{ id: "saved", label: $tr("params.label.saved_templates") }] : []),
    ...STANDARD_LABEL_GROUPS.map((g) => ({
      id: g.group,
      label: g.group.split(" (")[0],
    })),
  ]);

  const query = $derived(search.trim().toLowerCase());

  const matchesQuery = (text: string) => !query || text.toLowerCase().includes(query);

  const filteredPresets = $derived(
    activeCategory === "all" || activeCategory === "saved"
      ? presets
          .map((item, idx) => ({ item, idx, label: item.title || `${item.width}×${item.height}${item.unit}` }))
          .filter((entry) => matchesQuery(entry.label))
      : [],
  );

  const filteredGroups = $derived(
    STANDARD_LABEL_GROUPS.filter((g) => activeCategory === "all" || activeCategory === g.group)
      .map((g) => ({
        group: g.group,
        items: g.items.filter((item) => matchesQuery(`${item.title} ${g.group}`)),
      }))
      .filter((g) => g.items.length > 0),
  );

  const pickPreset = (idx: number) => {
    onPresetSelected(idx);
    open = false;
  };

  const pickStandard = (tpl: StandardLabelTemplate) => {
    onStandardSelected(tpl);
    open = false;
  };
</script>

{#if open}
  <div class="picker-panel border rounded p-2 mb-2">
      <div class="input-group input-group-sm mb-2">
        <span class="input-group-text"><MdIcon icon="search" /></span>
        <input
          type="text"
          class="form-control"
          placeholder="Filter by size or model (e.g. 50×30, T25, Round, D11)..."
          bind:value={search} />
        {#if search}
          <button type="button" class="btn btn-outline-secondary" onclick={() => (search = "")}>
            <MdIcon icon="close" />
          </button>
        {/if}
      </div>

      <div class="d-flex flex-wrap gap-1 mb-2">
        {#each categories as cat (cat.id)}
          <button
            type="button"
            class="btn btn-sm py-0 px-2 {activeCategory === cat.id ? 'btn-primary' : 'btn-outline-secondary'}"
            onclick={() => (activeCategory = cat.id)}>
            {cat.label}
          </button>
        {/each}
      </div>

      <div class="picker-scroll">
        {#if filteredPresets.length > 0}
          <div class="group-heading text-secondary small fw-semibold mb-1">
            {$tr("params.label.saved_templates")}
          </div>
          <div class="template-grid mb-2">
            {#each filteredPresets as entry (entry.idx)}
              <div
                role="button"
                tabindex="0"
                class="template-card border rounded p-1 d-flex flex-column align-items-center justify-content-between {selectedPresetIndex ===
                entry.idx
                  ? 'border-primary'
                  : ''}"
                onclick={() => pickPreset(entry.idx)}
                onkeydown={(e) => e.key === "Enter" && pickPreset(entry.idx)}>
                <div class="card-thumb d-flex align-items-center justify-content-center w-100">
                  <LabelPreviewSvg
                    width={entry.item.width}
                    height={entry.item.height}
                    printDirection={entry.item.printDirection}
                    shape={entry.item.shape}
                    split={entry.item.split}
                    splitParts={entry.item.splitParts}
                    tailPos={entry.item.tailPos}
                    tailLength={entry.item.tailLength}
                    maxWidth={84}
                    maxHeight={40} />
                </div>
                <div class="card-title text-center text-truncate w-100 mt-1" title={entry.label}>
                  {entry.label}
                </div>
              </div>
            {/each}
          </div>
        {/if}

        {#each filteredGroups as group (group.group)}
          <div class="group-heading text-secondary small fw-semibold mb-1">{group.group}</div>
          <div class="template-grid mb-2">
            {#each group.items as item (item.title)}
              <div
                role="button"
                tabindex="0"
                class="template-card border rounded p-1 d-flex flex-column align-items-center justify-content-between {selectedPresetIndex ===
                  -1 && selectedLabel === item.title
                  ? 'border-primary'
                  : ''}"
                onclick={() => pickStandard(item)}
                onkeydown={(e) => e.key === "Enter" && pickStandard(item)}>
                <div class="card-thumb d-flex align-items-center justify-content-center w-100">
                  <LabelPreviewSvg
                    width={item.width}
                    height={item.height}
                    printDirection={item.printDirection}
                    shape={item.shape}
                    split={item.split}
                    splitParts={item.splitParts}
                    tailPos={item.tailPos}
                    tailLength={item.tailLength}
                    maxWidth={84}
                    maxHeight={40} />
                </div>
                <div class="card-title text-center text-truncate w-100 mt-1" title={item.title}>
                  {item.title}
                </div>
              </div>
            {/each}
          </div>
        {/each}

        {#if filteredPresets.length === 0 && filteredGroups.length === 0}
          <div class="text-center text-secondary small py-3">No matching templates</div>
        {/if}
      </div>
  </div>
{/if}

<style>
  .picker-panel {
    background-color: var(--bs-tertiary-bg);
  }

  .picker-scroll {
    max-height: 280px;
    overflow-y: auto;
    padding-right: 2px;
  }

  .template-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
    gap: 6px;
  }

  .template-card {
    background-color: var(--bs-body-bg);
    cursor: pointer;
    min-height: 74px;
    transition: border-color 0.12s ease;
  }

  .template-card:hover {
    border-color: var(--bs-primary) !important;
  }

  .card-thumb {
    min-height: 44px;
  }

  .card-title {
    font-size: 0.75rem;
    line-height: 1.2;
  }
</style>
