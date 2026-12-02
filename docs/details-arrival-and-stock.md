# Details arrival checklist and 3D inventory

Compact mode hides Today's Agenda repeat/remove controls (including the repeat option at creation); checking and adding ordinary items remain available.

Closing now starts with an On Arrival checklist. Items use the existing closing list with `phase: arrival`, so they share midnight reset, notes, crossed-out states and daily history. Arrival has its own text reorder action; ordinary Closing reorder cannot delete arrival items. Editing a closing item allows changing its section. Definitions remain usable in the local staff workspace on logout, with checks cleared.

Details → 3D Inventory is a dated stock/cash ledger. Defaults are Nail Savers $2, Stanley Keychains $6, Earrings $6. Users can add types, rename them or change prices. Each count stores its own price per product/color, preserving historical comparisons when catalog prices change.

The first count establishes opening stock and cash. For each later count:

- Units presumed sold = previous quantity + stock added − quantity now − non-sale removals.
- Expected envelope = prior expected envelope + presumed sales − cash withdrawn + non-sale cash deposits.
- Unexplained shortfall = expected envelope − counted cash (positive means short, negative means over).

The expected envelope carries forward, so a prior unexplained gap is not silently erased by recording another count. All calculations use integer cents. Extra stock must be accounted for as Added stock; invalid timelines are rejected. Counts can be edited or deleted, with subsequent comparisons recalculated. Keep zero-stock rows for clarity: removing a row assumes its previous stock was sold. Historical missing money before the first count cannot be inferred without entering an earlier baseline.

`detailsInventory` is a separate account/guest root save field, included in cloud sync and JSON backups. Stock counts, cash and custom item types are not copied into the staff workspace or another account on logout. No SQL or Notion changes are required.

Tests: `node tests/work-inventory-model.cjs` and `node tests/details-stock-browser.cjs`, plus existing Details/workspace regressions.
