---
created: 2026-12-04
updated: 2026-12-04
---

# Requirements Document: Company form keeps what was sent

## Introduction

On `/company`, after the user presses "Save company", the form shows the values it had when the page loaded: blank for a new company, the old values for an existing one. The save itself is stored correctly, and a reload shows it. The same happens after a failed save, so a user who made one mistake loses everything they typed. Found in the last check of `.kiro/specs/frontend/` (progress, task 12).

Cause: `CompanyEditor` passes the values from page load to `CompanyForm`, whose fields are uncontrolled, and React resets a form after its action runs.

### Proposed defaults

Values marked **(proposed)** were chosen by the agent. The user asked for the fix on 2026-12-04 ("Make the fix"), which this spec takes as their confirmation.

---

## Requirements

### Requirement 1: Keep what was sent

**User Story:** As a company owner, I want the form to keep what I typed when I save, so that I can see what is stored and fix a mistake without retyping.

#### Acceptance Criteria

1. WHEN a save succeeds, THE form SHALL show the values that were sent, with the success message.
2. WHEN a save fails (a message or a reference error), THE form SHALL show the values that were sent, with the error.
3. THE values shown SHALL be read from the sent form with the same reader the server uses (`rawProfileOf` in `companies/form.ts`), so empty rows are dropped and one empty row is added, as on a page load. **(proposed)**
4. THE field names, the hidden row counts, the Server Action and the strip SHALL not change.
5. THE status tag beside the title SHALL stay as it was on page load until the next page load. **(proposed: out of scope, the success message already says the company is pending a check)**
