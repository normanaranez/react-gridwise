---
'@gridwise/react': patch
---

The search box no longer loses a letter typed while a big grid is still applying the previous search. `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows.
