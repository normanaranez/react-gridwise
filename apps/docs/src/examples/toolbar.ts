import type { ToolbarControls } from '@gridwise/react';

// The grid shows only search by default; the docs turn every toolbar control on.
export const allToolbarControls: ToolbarControls = {
  search: true,
  undoRedo: true,
  density: true,
  export: true,
  shortcuts: true,
  sidebarToggle: true,
};
