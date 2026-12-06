/**
 * Where the terminal wraps a detail's text: the scroll box's own width once it is laid out, which is a
 * cell narrower while its scrollbar shows; before that, the pane's width less the body's padding (a cell
 * each side). Never wider than that padded width, and never under 12 cells.
 */
export function terminalDetailLineWidth(paneWidth: number, viewportWidth?: number | null): number {
  const padded = paneWidth - 2;
  const available = viewportWidth != null && viewportWidth > 0 ? Math.min(viewportWidth, padded) : padded;
  return Math.max(available, 12);
}
