# .kiro at the repo root

This folder holds the template's specs and steering, so the Kiro work is visible at the top of the repo.

Each folder also has its own `.kiro/`, with specs, steering and hooks:

- `skeleton-crew/.kiro/`
- `pharmadb/.kiro/`
- `cargolinq/.kiro/`

The hooks are not copied here. They run `pnpm check`, which works inside one project folder, not at this root.
