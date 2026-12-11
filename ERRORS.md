# ERRORES - Scoundrel's Quest
Listado de errores y soluciones.
# Listado 
## ERR01-ShellDenyRompeFreeTier
- Síntoma: agente custom (`coordinator`/`planner`/`reviewer`) con modelo free del provider `Console` falla al instante con `OpenCode's free tier can only be used from within OpenCode`, aun dentro de la TUI y con sesión `OpenCode Console` válida. Con modelo Google funciona; el agente `build` con el mismo modelo free funciona.
- Causa: en OpenCode v2.0.22, una regla `permissions: [{action: shell, resource: "*", effect: deny}]` en el frontmatter del agente rompe el provider `Console` (verificado por bisección con agentes sonda: solo `shell deny` dispara el 403; `edit`/`webfetch`/`websearch`/`subagent deny` y `shell ask`/`allow` no).
- Solución: usar `effect: ask` (no `deny`) en la regla `shell "*"` de los 4 agentes y apoyarse en el texto del prompt (`NUNCA ejecutes shell…`). Re-verificar tras editar con `opencode run --agent <agente> --model "opencode/<modelo>-free#medium" "…"`.

## ERR02-CRLFDobleGit
- Síntoma: `git status` muestra miles de ficheros modificados pero `git diff` solo unos pocos; `git update-index --refresh` responde `needs update` sin limpiar la caché.
- Causa: Git for Windows tiene `core.autocrlf=true` en la configuración de sistema y el git de MSYS2 (`devkitPro`) no; el árbol de trabajo queda a LF mientras la caché stat del índice apunta a tamaños CRLF.
- Solución: `.gitattributes` en la raíz con `* text=auto eol=lf` y refrescar la caché por lotes con `git update-index --really-refresh -- <ficheros>` (`--stdin` falla en esta versión). No usar `git restore --source=HEAD` sobre ficheros con cambios staged: restaura HEAD en el worktree y desincroniza el índice.

## ERR03-CheckRulesMSYS2
- Síntoma: `node scripts/check-rules.mjs` aborta con `check-rules: esto no es un repositorio git` aunque se ejecute dentro del repo.
- Causa: si el primer `git` del PATH es el de MSYS2/devkitPro, `git rev-parse --show-toplevel` devuelve una ruta POSIX (`/c/...`) y `process.chdir` falla en Windows.
- Solución: anteponer `C:\Program Files\Git\cmd` al PATH al ejecutar el script o normalizar la ruta en `scripts/check-rules.mjs` (pendiente).