# Design System: AstraWings Mobile

## 1. Visual Theme & Atmosphere
La estética general de AstraWings se basa en la **Opción B: Azul de Medianoche & Hueso (Midnight Navy & Bone)**. Esto evoca el mundo náutico clásico y la aviación de lujo de alta gama. El ambiente es limpio, espacioso, ordenado y deliberadamente restrained (refrenado), transmitiendo confianza, exclusividad y serenidad editorial.

## 2. Color Palette & Roles

### Light Mode (Día / Lino Limpio)
- **Fondo General (`background`):** `#F5F5F3` — Un tono lino/hueso muy suave que reduce el deslumbramiento y se siente orgánico y premium.
- **Fondo de Tarjeta (`card`):** `#FFFFFF` — Blanco puro para resaltar los contenedores sobre el fondo lino.
- **Texto Principal (`text`):** `#0F172A` — Azul pizarra casi negro para una legibilidad exquisita.
- **Texto Secundario (`textSecondary`):** `#475569` — Gris pizarra medio para datos de telemetría y descripciones secundarias.
- **Acento Primario (`primary`):** `#1E293B` — Azul tinta/medianoche muy oscuro para botones importantes y marcas de estado premium.
- **Bordes (`border`):** `#E2E8F0` — Líneas ultra-delgadas y sutiles para delimitar secciones.

### Dark Mode (Noche / Cabina de Vuelo)
- **Fondo General (`background`):** `#090D16` — Azul medianoche profundo, que emula el cielo nocturno de gran altitud.
- **Fondo de Tarjeta (`card`):** `#111827` — Azul oscuro apagado para elevar elementos en capas.
- **Texto Principal (`text`):** `#F8FAFC` — Blanco tiza suave con gran contraste.
- **Texto Secundario (`textSecondary`):** `#94A3B8` — Gris azulado sutil.
- **Acento Primario (`primary`):** `#60A5FA` — Azul claro/celeste para mantener la legibilidad y resaltar el estado activo en la oscuridad.
- **Bordes (`border`):** `#1F2937` — Líneas oscuras pero visibles.

## 3. Typography Rules
- **Encabezados Principales:** Utilizar pesos muy gruesos (como `Bold` o `Black`) combinados con tipografías sans-serif muy espaciadas.
- **Datos de Telemetría (precios, números de vuelo, capacidades):** Usar fuentes monoespaciadas (`monospace` o `ui-monospace`) en tamaños pequeños con espaciado amplio, dándole un look de precisión técnica.
- **Límites de texto:** El texto principal no debe tener líneas de lectura extremadamente largas (máximo 60-70 caracteres por línea) para facilitar la lectura rápida en dispositivos móviles.

## 4. Component Stylings
- **Radios de Borde (`border-radius`):** Las tarjetas principales no deben tener bordes exageradamente redondeados. El límite superior es de `12px` a `16px`. Los botones de acción usan esquinas de `8px` o píldoras completas únicamente cuando son etiquetas pequeñas (badges).
- **Sombras:** Se prohíbe el uso de sombras difusas masivas (como blurs superiores a `15px` combinados con bordes de 1px). Se prefiere usar bordes de separación delgados (`1px solid`) para delimitar tarjetas.
- **Efectos de Desenfoque:** Usar `expo-blur` en menús de pestañas, barras de navegación y diálogos superpuestos para fusionar los colores de fondo suavemente sin saturar la vista.

## 5. Layout Principles
- **Bento Grid Móvil:** La información de vuelos y aeronaves debe estructurarse en celdas limpias con tamaños variados (2x2 o 1x2) para romper la monotonía de tarjetas verticales idénticas repetidas en bucle.
- **Espacio en Blanco (Negativo):** Dejar un margen mínimo de `20px` en los costados de las pantallas y separar secciones por al menos `24px` a `32px` para permitir que la interfaz "respire".

## 6. Motion & Interaction (emil-design-eng)
- **Presión Interactiva:** Todos los botones y tarjetas táctiles deben envolverse en un micro-escalado dinámico que reaccione reduciéndose a `0.97` al tacto utilizando `react-native-reanimated`.
- **Entradas en Cascada (Stagger):** Listas y colecciones de tarjetas se renderizan con un retraso secuencial de `40-60ms` por elemento, creando un flujo de revelación orgánico y ordenado.
- **Efecto de Salida Rápida:** Las salidas y descarte de pantallas (dismissals) deben ser el doble de rápidas que las entradas (aproximadamente `150ms` a `200ms`) utilizando curvas `ease-out`.

## 7. Anti-Patterns (Banned)
- Bordes izquierdos o derechos de color grueso superior a `1px` en alertas o tarjetas.
- Textos con degradados de color en encabezados (usar colores sólidos bien contrastados).
- Sombras negras pesadas sobre fondos claros.
- Animación de elementos escalando desde `0` (debe partir de `0.95` e interpolar opacidad).
