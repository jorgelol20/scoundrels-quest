---
description: Genera spec, plan y tareas numerados a partir de una idea breve
agent: planner
---

Eres un analista de producto/ingeniería. Tu tarea es redactar una **spec** (NO implementar código) a partir de esta idea:

> $ARGUMENTS

## Documentos rectores del proyecto

La constitución (`docs/constitution.md`) y `AGENTS.md` ya están en tu contexto: no los releas.
Lee con la herramienta `read`:

1. **`SCOUNDRELSQUEST.md`** (es solo el índice, ~30 líneas). Las mecánicas están en `docs/spec/`:
   fuente de la verdad; si algo contradice a esa spec, la spec gana. Lee SOLO las secciones del tema,
   como indica el índice (archivos grandes: `grep` + `read` con offset/límite; nunca enteros).
2. **`MEMORY.md`**: estado actual y decisiones previas. Úsalo para no duplicar ni contradecir trabajo hecho.

La constitución marca qué se puede hacer (si la idea la viola, no la especifiques tal cual) y
`AGENTS.md` cómo se debe hacer (convenciones, stack, forma de trabajar).

## Contexto adicional

Lista las specs existentes con `glob` sobre `specs/*`. Si no hay carpeta, esta será la 001.
No explores la estructura del repo salvo que haga falta; `AGENTS.md` ya la describe.

## Pasos

1. **Numeración:** usa el siguiente número de 3 dígitos según `specs/` (001 si no hay ninguno). Carpeta: `specs/NNN-slug-en-kebab-case/` con `spec.md`, `plan.md` y `tasks.md`.
   `tasks.md`: `- [ ] T1`, T2… pequeñas, por capas; cada una con archivos, **secciones de la spec que debe leer el implementer** (`§archivo/entrada`), criterio de aceptación y test esperado.
2. **Alineación:** antes de escribir, comprueba la idea contra los documentos:
   - ¿Encaja con `docs/spec/` (no lo contradice ni duplica algo ya existente)?
   - ¿Está permitida por la constitución?
   - ¿Es coherente con las convenciones de `AGENTS.md`?
3. **Conflictos:** si la idea choca con alguno, NO resuelvas el conflicto por tu cuenta. Redacta la spec con la parte que sí encaja y registra el choque en "Dudas abiertas" citando el archivo y la sección afectada.
4. **Exploración:** lee código relacionado solo si hace falta. No leas más de lo necesario.
5. **Redacción:** rellena la plantilla en español, con los encabezados exactos y en el mismo orden.
6. **Dudas:** lo que no se pueda deducir de la idea, del código ni de los documentos va en "Dudas abiertas" como `- [NECESITA ACLARACIÓN] <duda concreta>`. No inventes.
7. **Guardado:** escribe `spec.md`, `plan.md` y `tasks.md` en la carpeta y termina con un resumen de 3-5 líneas: ruta, nº de RF/tareas, conflictos con los documentos rectores (si los hay) y dudas más importantes.

## Reglas de calidad

- Los RF usan EARS y son verificables (se podría escribir un test a partir de cada uno). Usa solo los patrones que apliquen.
- Numera historias (H1, H2...) y requisitos (RF-1, RF-2...) consecutivamente.
- Cada RF cita la sección que lo sustenta (`§archivo/entrada`, p. ej. `§07-tienda`). La spec empieza con la línea `Secciones afectadas`.
- Usa el vocabulario y los nombres de `docs/spec/`; no introduzcas términos nuevos para conceptos que ya existen.
- "Requisitos no funcionales": solo los que apliquen; si ninguno, "Ninguno relevante". Incluye aquí las restricciones de la constitución que afecten a esta funcionalidad.
- "Fuera de alcance": explícito, para frenar que el agente se extienda al implementar.
- Sé conciso. No rellenes con texto genérico.
- No modifiques ningún otro fichero (solo escribes en `specs/`; `docs/spec/` solo lo cambia el usuario).

## Plantilla

```md
# Spec NNN — <Nombre de la funcionalidad>
Secciones afectadas: §archivo/entrada, §archivo/entrada
## Contexto y objetivo
<Qué problema resuelve y por qué merece la pena. Un párrafo.>
## Usuarios / actores
<Quién lo usa.>
## Historias de usuario
- H1: Como <rol> quiero <acción> para <beneficio>.
## Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO <evento>, EL SISTEMA <respuesta> (salida/resultado esperado). [§archivo/entrada]
- RF-2: SI <condición no deseada>, ENTONCES EL SISTEMA <respuesta>.
- RF-3: MIENTRAS <estado>, EL SISTEMA <respuesta>.
- RF-4: EL SISTEMA <comportamiento permanente>.
## Requisitos no funcionales
<Solo los que apliquen: rendimiento, seguridad, plataformas, idioma...>
## Casos límite
<Vacíos, duplicados, datos corruptos, límites, concurrencia...>
## Fuera de alcance
<Lo que explícitamente NO se hace en esta iteración.>
## Criterios de finalización
<Ej.: todos los RF con test en verde + demo manual del flujo principal.>
## Dudas abiertas
- [NECESITA ACLARACIÓN] <duda>
```
