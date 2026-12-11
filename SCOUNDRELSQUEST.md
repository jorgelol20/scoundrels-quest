# === SCOUNDRELSQUEST.MD — ÍNDICE ===

Las mecánicas del juego están en `docs/spec/`, una sección por archivo. Este archivo es
solo el índice: la fuente de verdad son los archivos enlazados (principio 2).
Los tamaños son orientativos (líneas con contenido).

| Archivo | Contenido | Tamaño | Cómo leerlo |
|---|---|---|---|
| `docs/spec/01-resumen.md` | Qué es el juego, baraja base, flujo general | ~6 | entero |
| `docs/spec/02-cartas.md` | Enemigos (picas/tréboles y su crecimiento por ronda), armas (diamantes), curaciones (corazones) | ~95 | por encabezado (`## ENEMIGOS`, `## ARMAS`, `## CURACIONES`) |
| `docs/spec/03-personajes.md` | Los 12 personajes (`habilidad_id` apunta a su habilidad) | ~90 | por entrada |
| `docs/spec/04-habilidades.md` | Las 12 habilidades: descripción, `codigo`, `efectos`, `coste_oro`, `usos_por_ronda` | ~215 | por entrada |
| `docs/spec/05-modificadores.md` | Selección y probabilidades por nivel/ronda, y los 32 modificadores con sus `efectos` | ~310 | cabecera + por entrada |
| `docs/spec/06-combate.md` | Reglas de combate, redondeo, robo de vida | ~18 | entero |
| `docs/spec/07-tienda.md` | Oro, fórmulas `calculateWeaponPrice` / `calculateHealPrice`, precio de modificadores | ~28 | entero |
| `docs/spec/08-minibosses.md` | Reina Slime, Araña, Chamán Demoniaco, Guantes, Reina de los ladrones, Rey Hada, Mímico | ~22 | entero |
| `docs/spec/09-bosses.md` | Bosses cada 10 rondas: Rey Lich, Drácula, Zombie putrefacto | ~15 | entero |
| `docs/spec/10-salida-derrotas.md` | Salir, recargar, derrota/victoria y guardado | ~6 | entero |

## Cómo consultar (NUNCA leas los archivos grandes enteros)

1. Elige el archivo por la tabla o por una palabra clave con la herramienta `grep` sobre `docs/spec/`.
2. Archivos 01 y 06–10: léelos enteros (son cortos).
3. Archivo 02: `grep` de `^#` para localizar el encabezado y lee solo ese tramo.
4. Archivos 03, 04 y 05 (una entrada por elemento, ~9 líneas cada una):
   - Listar entradas con su línea: `grep` de `'nombre' =>` en ese archivo.
   - Leer una entrada: `grep` de `'nombre' => 'Nombre exacto'` y `read` desde esa línea (offset)
     con ~15 líneas de límite (hasta ~22 si tiene varios `efectos`).
5. En `05-modificadores.md`, antes de las entradas hay un bloque con la selección aleatoria y las
   probabilidades por nivel: léelo desde el inicio hasta la primera entrada.
6. Personaje ↔ habilidad: busca el personaje en 03 y su habilidad en 04 por nombre o `codigo`.
7. Cita siempre la sección en specs y tareas con este formato: `§05-modificadores/Drenaje de Vitalidad`,
   `§07-tienda`, `§02-cartas/ARMAS`.
