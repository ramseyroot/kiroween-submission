---
created: 2026-12-04
updated: 2026-12-04
---

# Implementation Plan: Company form keeps what was sent

- [x] 1. Keep the sent values in the company editor
  - Mode: sequential
  - Writes: src/features/companies/ui/CompanyEditor.tsx
  - Keep the values read from the sent form and mount the form again with them (design D1). Check it with Playwright and `pnpm check` (design D2).
  - _Requirements: 1.1 to 1.4_
