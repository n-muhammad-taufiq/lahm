---
description: Mandatory pre-implementation gates for Lahm screen-by-screen UI development
---

# Lahm Pre-Implementation UI Gates

Before writing, editing, or planning code changes for any Lahm UI screen:

1. **Plan & Execution Prompt Accessibility Gate (Mandatory Stop):**
   - Locate and read every implementation plan and execution prompt referenced for the task (e.g., `docs/implementation/.../*_IMPLEMENTATION_PLAN.md`, `*_EXECUTION_PROMPT.md`, or explicitly referenced planning artifact files).
   - If any referenced plan or execution prompt is missing, unreadable, or inaccessible, **STOP immediately**, do NOT start implementation, and report the exact inaccessible file(s) to the user.

2. **Stitch Screenshot Attachment Gate (Mandatory Stop):**
   - For every screen-by-screen UI implementation request, verify that the user has attached/shared the **Stitch design screenshot image** in the current request.
   - If the user forgot to attach the Stitch design screenshot, **STOP immediately** — do NOT proceed to inspect code, read Stitch MCP, or write files — and tell the user right away that the Stitch screenshot is missing so they can attach it.
   - *(Exemption: Explicit non-screen tasks such as shared design-token/package setup, review fixes where the screenshot was already provided on the screen turn, or requests where the user explicitly waives attaching a screenshot.)*
