---
'@gridwise/react': major
---

New `toolbarControls` prop chooses which built-in toolbar controls show: `search`, `undoRedo`, `density`, `export`, `shortcuts` and `sidebarToggle`.

**Breaking:** the toolbar now shows only the search box by default. To get the 1.x toolbar back, pass:

```tsx
<DataGrid toolbarControls={{ undoRedo: true, density: true, export: true, shortcuts: true, sidebarToggle: true }} />
```

Keyboard shortcuts keep working whether or not their button shows. See [Toolbar](https://normanaranez.github.io/react-gridwise/features/toolbar).
