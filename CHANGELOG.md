# 2026.12.0

* Offline apps rework:
* All apps now use Tauri (Android app used Capacitor).
* All apps now use native Bluetooth / Serial (instead of Web Bluetooth and Serial).
* Add linux support.
* Offline ZPL import/export.
* Add webp to image filter.
* Store size unit and dpmm in current label parameters (it was previously stored in pixels).
* Auto trim the canvas to fit into the printhead size.
* Highlight canvas dead zones using printhead size.
* Now you can associate label preset with RFID barcode.
* Add "Input areas" to presets.
* Label preset can be created automatically upon the user's request to the NIIMBOT cloud.
* The font size has been reduced for preset and template names.
* Translations are imported dynamically now.
* Moved page buttons in print preview to canvas bottom.
* Allow rotate barcode and qrcode by 90 degrees.
* Allow import labels directly to canvas.
* Add DataMatrix object (with GS1/FNC1 capabilities),
* Use 1 mm grid snapping and grid lines (10 mm major lines) when label size unit is mm.
* Add configurable tail alignment (`start` / `center` / `end`), unsplit tail support, and printable-bounds centering/fitting for tailed labels.

# 2026.10.1

* Fix label options not open on disconnected printer.

# 2026.10.0

* Support grayscale printing (currently supported on B1 Pro, B2 Pro, B21 Pro printers).
* Fix Arabic RTL text cursor and selection.
* Parse nested variables (example: `{dt+{var}d}`).
* Auto use `D110M_V4` print task for `protocolVersion 4+` printers.
* Standardize template and saved label JSON import/export.
* Add character spacing field.
* Add preset print offset and replace support.
* Move label delete and export buttons to popup on mobile.
* Most of the dropdowns are modal dialogs now.
* Custom input dialog when editing text.
* Custom confirm dialog.
* Larger label/template/preview dialogs.
* Warn on tab close with unsaved changes.
* Do not show warning when loading label if no unsaved changes.
* Fix size inputs resetting on every keystroke.
* Fix circle size: typing a size only grew the selection, and dragging a corner did not update the size inputs.
* Apply position and size inputs live.
* Fix position inputs not updating after centering, arrow key moves and dragging until the object was reselected.
* Fix rectangle, QR code and ArUco disappearing and shapes looking pixelated while resizing with handles.
* Fix page shifting sideways when the vertical scrollbar appears.
* Fix centered objects landing on half pixels, which looked blurry in preview and print.
* Add screentone effect.
* Move objects by 1 pixel with the mouse (5 pixel grid snapping only when the grid is enabled).
* Do not auto apply parameters when selecting label preset.
* Add auto shutdown option to the printer menu.
* Add saved templates sorting type/direction.
* Auto set label type from RFID in preview dialog.
* Replace barcode implementation with JsBarcode and add new barcode types.
* Barcode scaling is now automatic and calculated from the object size.
* Make post-process slider values editable number boxes in the print preview dialog.
* Fix slow printing and firmware transfers when the browser tab is in the background.
* Web Bluetooth: retry GATT connection when the link drops during service discovery.
* Printer menu: add "apply rfid dimensions" button.

# 2026.9.0

* Add changelog (starts from commit 48ce74).
* Add dual color printing support:
  - Add red color to vector objects.
  - Add red/black threshold post-processing.
* Use single PrintStart/PrintEnd session for multi-page printing.
* Fix print progress calculation.
* Display more characteristics at the printer info menu.
* Fix status poll not stopped sometimes.
* Fix version detection for non-very-old printer models.
* Fail on connecting to a non-printer port.
* Add send progress (on printing).
* Printer menu rework:
  - Strings are i18n now.
  - Menu now display most important things.
  - Details moved to separate menu.
  - RFID usage progress bars.
  - RFID paper type and dimensions (for modern printers).
  - Sound settings sliders.
* Add datetime duration parsing (example: `{dt+3d}`, `{dt-3h}`, `{dt+1w|YYYY-MM-DD}`).
