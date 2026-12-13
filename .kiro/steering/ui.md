# UI del dashboard

Referencia visual: `design/prototype.html` (ábrelo en el navegador; el selector de abajo a la derecha cambia de estado). Estas reglas **prevalecen sobre la paleta y el layout de `design.md`**. El prototipo es una guía, no código para copiar: la app se escribe en React + Tailwind.

## Qué skill usar

- **Dashboard (esta app):** `/unslop:unslop`. El taste-skill excluye dashboards.
- **Landing o página pública:** `taste-skill`, y `unslop` al final para revisar.

## Dirección

- **Producto:** un analista sigue un ejercicio purple team en un laboratorio AWS y decide qué correcciones se aplican.
- **Carácter:** exacto, forense, sereno.
- **Mundo:** el kintsugi, la cerámica rota que se repara con oro.
- **Momentos:** el puntaje antes → después y la cadena de cinco técnicas.
- **Firma:** la **costura de oro**, una línea fina e irregular que marca lo reparado. Solo en el puntaje y en las recomendaciones aplicadas.

## Tokens

```css
@theme {
  --color-*: initial;        /* quita la paleta por defecto de Tailwind */
  --color-sidebar: #0f0f10;  --color-page: #141415;
  --color-card: #19191b;     --color-raised: #232325;
  --color-line: rgb(237 237 237 / 0.08);
  --color-ink: #ededed;      --color-ink-2: #a1a1a6;  --color-muted: #85858b;
  --color-gold: #d8a84e;     /* reparado y acción principal */
  --color-attack: #e5484d;   /* atacante */
  --color-defend: #5b9dee;   /* defensor */
  --color-ok: #4cc38a;       /* detectado, evidencia válida */
  --font-sans: "IBM Plex Sans", system-ui, sans-serif;
  --font-mono: "IBM Plex Mono", Consolas, monospace;
}
```

## Reglas

- Espaciado en rejilla de 4. Radios: controles 8, tarjetas 12.
- Tamaños: 12, 13, 14 y 28–32 para cifras. Pesos 400, 500 y 600. Cifras con `tabular-nums`. Mono solo para IDs, hashes, horas y eventos.
- Frases en minúscula normal: nada de `KILL SWITCH` ni encabezados en mayúsculas.
- Textos de la interfaz en español, sin exclamaciones ni emojis.
- La consola muestra cada decisión como: qué vio → por qué → qué hizo → qué pasó. Las rechazadas dicen `Rechazada` y el motivo. El veredicto va sobre la línea de tiempo.
- Cada técnica muestra inicial → reataque (`Éxito`, `Bloqueada`, `Detectada`). La costura marca solo las que cambiaron.
- El color nunca es la única señal: cada estado lleva también su texto.
- Sin degradados, brillos, sombras de color ni neón. Profundidad por superficie y línea fina.
- Animación: solo el punto de un run activo y transiciones de color de 150 ms. Respeta `prefers-reduced-motion`.
- Foco de teclado visible (`outline` de 2px en oro).
- Cada panel tiene estado de carga, vacío y error propios; un error no tapa los datos ya recibidos.

## Layout

Grid `240px | 1fr | 320px`, barra superior de 64px, sin scroll horizontal a 1280×720. Derecha: la línea de tiempo arriba, las recomendaciones con scroll propio y la evidencia fija abajo. Centro: cadena de técnicas **arriba** y consola debajo, sin pestañas, para ver las dos a la vez.

## Antes de dar una pantalla por terminada

Compárala con el prototipo a 1280×720 y pasa la lista de comprobación de `unslop`.

<sub>Tokens y proceso basados en unslop de Damir Sokolovsky (@heydamir), CC BY 4.0.</sub>
