---
description: Planifica una nueva funcionalidad sin tocar código.
agent: planner
---
Quiero implementar una nueva funcionalidad: $ARGUMENTS

Antes de responder lee `MEMORY.md` (estado actual del proyecto) y el índice `SCOUNDRELSQUEST.md`;
de `docs/spec/` lee solo las secciones afectadas (nunca los archivos grandes enteros).
La constitución y `AGENTS.md` ya están en tu contexto.

1. Cómo la vas a implementar, respetando las reglas de `AGENTS.md` (y de `front/AGENTS.md` o `back/AGENTS.md` según toque).
2. Qué secciones de la spec afecta (`§archivo/entrada`) y si choca con alguna.
3. Qué archivos vas a modificar y qué cambia en cada uno.
4. Los casos límite y las dudas que debo decidir yo antes de empezar.
5. Qué actualizarías en `AGENTS.md` (raíz, `front/` o `back/`) y en `MEMORY.md`.

No modifiques ningún archivo hasta que se apruebe el plan y se pase al modo `Build`.
