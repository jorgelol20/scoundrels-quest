---
description: Planifica la implementación de un nuevo personaje.
agent: planner
---
Quiero implementar un nuevo personaje: $ARGUMENTS

Antes de responder lee `MEMORY.md` (estado actual del proyecto) y el índice `SCOUNDRELSQUEST.md`.
De `docs/spec/` NO leas `03-personajes.md`, `04-habilidades.md` ni `05-modificadores.md` enteros:
usa `grep` de `'nombre' =>` y lee solo 2-3 entradas parecidas al personaje nuevo, más las
secciones de reglas que afecten (combate, tienda, cartas) si hace falta.
La constitución y `AGENTS.md` ya están en tu contexto.

1. Cómo vas a implementar el personaje y su correspondiente habilidad, respetando las reglas de `AGENTS.md` (y de `front/AGENTS.md` o `back/AGENTS.md`).
2. Qué archivos vas a modificar y qué cambia en cada uno.
3. Los casos límite y las dudas que debo decidir yo antes de empezar.
4. Qué actualizarías en `AGENTS.md` (raíz, `front/` o `back/`) y en `MEMORY.md`.
5. Qué entradas nuevas habría que añadir a `docs/spec/03-personajes.md` y `docs/spec/04-habilidades.md`, con el texto exacto en el formato de las existentes (las añado yo).
6. El balance del nuevo personaje y posibles mejoras para no romper el flujo actual de juego.
7. Posibles problemas a largo plazo.
8. Comprobar con `glob` si existe un sprite/avatar del personaje dentro de `back/src/storage/app/public/personajes`.
9. Se deben traducir las descripciones del personaje y su habilidad (es/en) en las tablas de traducciones del back: indica qué registros y seeders hay que crear (requieren aprobación) y cómo se resuelve el locale. La estructura está en `back/AGENTS.md`.
10. La traducción de las descripciones al resto de idiomas no debe ser una traducción literal, sino una localización adaptada.
11. Creación de los logros de victoria y uso de habilidad, también con su traducción. Consúltame los nombres si no te los he indicado.

No modifiques ningún archivo hasta que se apruebe el plan y se pase al modo `Build`.
