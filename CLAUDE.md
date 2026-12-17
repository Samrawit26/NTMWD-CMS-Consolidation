<!-- COLABERRY:BEGIN -->
# NTMWD CMS Consolidation

This repo is the build for the NTMWD (North Texas Municipal Water District) CMS
Consolidation project. The Command Center (`index.html` at the repo root) is the
project's single source of truth for status — it reads `.colaberry/plan.json`,
`.colaberry/progress.json` and `.colaberry/manifest.json` at runtime. Do not
hard-code plan or progress data into the app; update those files instead.

Story docs live under `docs/stories/`.
<!-- COLABERRY:END -->
