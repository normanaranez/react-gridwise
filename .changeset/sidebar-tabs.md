---
'@gridwise/react': major
---

The sidebar's tabs can be turned on one by one with `sidebar.columns`, `sidebar.filters` and `sidebar.views`.

**Breaking:** only the **Columns** tab is on by default, and with a single tab the sidebar shows its panel without a tab strip. To get the 2.x sidebar back:

```tsx
<DataGrid sidebar={{ filters: true, views: true }} />
```

If you pass `sidebar.tabs`, the tabs you list stay on. With every tab off there is no sidebar and no toggle. See [Columns Sidebar](https://normanaranez.github.io/react-gridwise/features/sidebar).
