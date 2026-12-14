---
'@gridwise/react': patch
---

**GridWise moved to `@gridwise/react`.** This is the same code as 1.3.0, published under the new `@gridwise` npm organization so Vue and Svelte versions can join it later. To switch, run `npm uninstall @normanaranez/react-gridwise && npm install @gridwise/react` and replace `@normanaranez/react-gridwise` with `@gridwise/react` in your imports (including `/headless`, `/react-query` and `/styles.css`). The old package stays at 1.3.0 and gets no more releases.
