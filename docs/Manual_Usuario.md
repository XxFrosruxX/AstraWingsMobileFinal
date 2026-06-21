# PROYECTO DE FIN DE CARRERA: INGENIERÍA DE SISTEMAS
## MANUAL DE USUARIO OFICIAL DEL SISTEMA ASTRAWINGS
### Documento de Especificación de Software e Instrucciones de Uso Ilustradas

---

## ÍNDICE GENERAL

*   **GLOSARIO DE TÉRMINOS CLAVE**
*   **SECCIÓN 1: REQUISITOS GENERALES DEL SISTEMA**
    *   1.1 Requisitos del Dispositivo Cliente
    *   1.2 Requisitos de Conectividad y Backend
*   **SECCIÓN 2: ARQUITECTURA DE ACCESO Y PANTALLA INICIAL (PUNTO DE INTRUSIÓN)**
    *   2.1 Pantalla Inicial (Inicio de Sesión)
    *   2.2 Registro de Nuevos Usuarios
    *   2.3 Panel de Notificaciones
*   **SECCIÓN 3: PANTALLA PRINCIPAL (HOME) Y ESTRUCTURA DE NAVEGACIÓN**
    *   3.1 Menú Lateral Desplegable (Sidebar) y Accesibilidad Centralizada
    *   3.2 Pantalla de Flota Comercial
    *   3.3 Exploración de Rutas y Pie de Página (Footer)
    *   3.4 Pantalla de Inicio (Home) y Ajuste de Textos
    *   3.5 Hub de Innovación y Promociones
*   **SECCIÓN 4: FLUJO COMPLETO DE RESERVA DE VUELOS (PROCESO SECUENCIAL)**
    *   4.1 Fase 1: Explorar Vuelos y Filtros Avanzados
    *   4.2 Fase 2: Configuración de Pasajeros e Itinerario
    *   4.3 Fase 3: Asignación de Asiento (Mapa de Asientos)
    *   4.4 Fase 4: Registro de Información de Pasajeros
*   **SECCIÓN 5: GESTIÓN DE VIAJES Y COMPROBANTES (PUNTO FINAL DEL FLUJO)**
    *   5.1 Consulta de Reservas Activas (Mis Viajes)
    *   5.2 Tarjeta de Embarque Dinámica (Boarding Pass)
*   **SECCIÓN 6: SPLIT & FLY (COLABORACIÓN SOCIAL Y CHATBOT DE IA)**
    *   6.1 Portal AstraWings X Hub
    *   6.2 Conexión a Salas Compartidas de Split & Fly
    *   6.3 Gestión de la Sala Colaborativa (Votos y Chat)
    *   6.4 Funcionalidades del Chatbot AstraBot

---

## ÍNDICE DE FIGURAS

*   **Figura 1.1**: Formulario de registro "Únete a la tripulación"
*   **Figura 1.2**: Pantalla de inicio de sesión "Bienvenido de nuevo"
*   **Figura 1.3**: Panel lateral de notificaciones operativas
*   **Figura 2.1**: Menú lateral (Sidebar) con ajustes de accesibilidad expandidos
*   **Figura 2.2**: Catálogo detallado de la flota aérea comercial
*   **Figura 2.3**: Sección de Rutas Destacadas y estructura del Footer de soporte
*   **Figura 3.1**: Pantalla principal de búsqueda de vuelos en el Home
*   **Figura 3.2**: Sección de innovaciones del Hub X y cupones de promoción
*   **Figura 4.1**: Buscador avanzado de vuelos con campos de filtros rápidos
*   **Figura 4.2**: Pantalla de control de pasajeros y configuración de vuelos de retorno
*   **Figura 4.3**: Mapa de cabina 2D para selección de asientos interactiva
*   **Figura 4.4**: Formulario de información detallada de datos de pasajeros
*   **Figura 5.1**: Pantalla de gestión de vuelos confirmados "Mis Viajes"
*   **Figura 5.2**: Pase de abordar dinámico con Código QR de check-in rápido
*   **Figura 6.1**: Tarjetas del Hub X (Social, Colaborativo e Inteligente)
*   **Figura 6.2**: Tarjetas del Hub X (Transparencia Radical y Copiloto)
*   **Figura 6.3**: Formulario de creación y unión a salas de Split & Fly
*   **Figura 6.4**: Sala de votación colaborativa de vuelos sugeridos
*   **Figura 6.5**: Sección de chat interactivo y logs de actividad en Split & Fly

---

## GLOSARIO DE TÉRMINOS CLAVE

*   **IATA (International Air Transport Association)**: Código de tres letras que identifica de forma exclusiva a los aeropuertos del mundo (Ej: *UIO* para Quito, *GYE* para Guayaquil, *CUE* para Cuenca).
*   **Háptica (Haptic Feedback)**: Tecnología de retroalimentación física que produce vibraciones controladas en el dispositivo móvil al realizar pulsaciones.
*   **WebSocket**: Protocolo de red que permite la comunicación bidireccional y en tiempo real entre el servidor de sockets y los clientes móviles (usado en Split & Fly).
*   **Clean Search**: Modo de navegación de AstraWings que desactiva rastreadores publicitarios y cookies de terceros para asegurar tarifas transparentes sin incrementos artificiales.
*   **QR (Quick Response Code)**: Código de barras bidimensional que contiene información codificada (en la app, contiene la reserva y el asiento).
*   **Pasarela Transaccional**: Sistema intermedio encargado de validar los datos de pago con tarjetas de crédito/débito y procesar el cobro con el banco del usuario.

---

## SECCIÓN 1: REQUISITOS GENERALES DEL SISTEMA

Para garantizar el correcto desempeño de AstraWings, el dispositivo del usuario final debe satisfacer las siguientes especificaciones técnicas de hardware, software y red.

### 1.1 Requisitos del Dispositivo Cliente (Móvil)
*   **Sistema Operativo**:
    *   **Dispositivos Android**: Versión Android 8.0 (API 26 - Oreo) o superior.
    *   **Dispositivos iOS (Apple)**: Versión iOS 14.0 o superior.
*   **Hardware y Sensores**:
    *   **Pantalla**: Resolución mínima de 720x1280 píxeles. Soporte multitáctil.
    *   **Motor Háptico (Vibración)**: Requerido para la retroalimentación táctil de las notificaciones físicas y clics en botones de la aplicación.
    *   **Almacenamiento**: Mínimo 80 MB de espacio libre en disco para la instalación del archivo APK final y el caché local del sistema.
    *   **Memoria RAM**: 2 GB de RAM o superior recomendada para una fluidez óptima en las transiciones de mapas 2D y el chat en tiempo real.

### 1.2 Requisitos de Conectividad y Backend
*   **Acceso a Internet**: Conexión activa a redes móviles (3G, 4G, 5G) o redes Wi-Fi.
*   **Protocolos Habilitados**: Acceso a puertos estándar HTTP (80) y HTTPS (443) para el consumo de los microservicios REST de C# alojados en `runasp.net`.
*   **Puertos WebSocket**: Habilitación del tráfico por sockets para la comunicación interactiva en tiempo real del servidor `splitfly-server`.

---

## SECCIÓN 2: ARQUITECTURA DE ACCESO Y PANTALLA INICIAL (PUNTO DE INTRUSIÓN)

Esta sección define el proceso de ingreso a la aplicación y los campos detallados de registro de identidad.

### 2.1 Pantalla Inicial (Inicio de Sesión) - Punto de Entrada del Sistema
La pantalla de inicio de sesión constituye el primer punto de entrada oficial para todos los usuarios registrados.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.01.jpeg]

*   **Descripción del Diseño**: Fondo azul oscuro degradado con una imagen de la silueta de un avión.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Icono de Cabecera**: Círculo azul con un avión en color blanco en el centro.
    *   **Título del Sistema**: Texto principal *"AstraWings"* en color blanco y fuente sans-serif negrita.
    *   **Saludo**: Subtítulo *"Bienvenido de nuevo"* en color gris claro.
    *   **Selector de Idioma**: Botón en la esquina superior derecha que muestra la abreviatura e icono del idioma actual (Ej: *ES* con la bandera de España). Al presionarlo, despliega las opciones de idioma.
    *   **Input Correo Electrónico**: Caja de texto con bordes redondeados y un icono de sobre de carta. Contiene el placeholder *"Correo Electrónico"*.
    *   **Input Contraseña**: Caja de texto con un icono de candado en la izquierda, el placeholder *"Contraseña"*, y un icono de ojo tachado en la derecha para activar la visualización del texto.
    *   **Enlace de Recuperación**: Texto en color gris claro *¿Olvidaste tu contraseña?* alineado a la derecha.
    *   **Botón de Iniciar Sesión**: Botón rectangular con bordes redondeados de color azul brillante y texto *"Iniciar Sesión"* centrado en color blanco.
    *   **Enlace de Registro**: Texto en la parte inferior *¿Aún no tienes cuenta?* seguido de la frase en azul subrayado *Regístrate aquí*.

---

### 2.2 Registro de Nuevos Usuarios
Para los pasajeros que acceden por primera vez al sistema, esta pantalla recopila su perfil de identidad.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.01 (1).jpeg]

*   **Descripción del Diseño**: Estructura visual de fondo oscuro con un formulario de dos columnas en la sección superior y campos de ancho completo en la sección inferior.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Icono Superior**: Logotipo circular azul con la silueta de un usuario y un símbolo de suma (+).
    *   **Título de Sección**: Texto en blanco *"Únete a la tripulación"*.
    *   **Subtítulo**: Texto *"Crea tu cuenta en AstraWings en segundos."* en color gris.
    *   **Campos de Nombre y Apellido**: Ubicados en paralelo (dos columnas). Tienen iconos de usuario en el extremo izquierdo y placeholders *"Nombre"* y *"Apellido"*.
    *   **Selector de Tipo de Documento**: Caja desplegable (dropdown) configurada con *"DNI"* por defecto, acompañada de una flecha hacia abajo.
    *   **Input Documento**: Campo de texto para ingresar el número de identificación.
    *   **Input Teléfono**: Campo con icono de teléfono y placeholder *"Teléfono"*.
    *   **Selector de Fecha de Nacimiento**: Muestra la fecha seleccionada por defecto con formato de calendario.
    *   **Input Correo**: Campo de ancho completo con icono de sobre.
    *   **Input Contraseña**: Campo de ancho completo con icono de candado y placeholder *"Contraseña (Mín. 6)"*, con icono de ojo para control de privacidad.
    *   **Botón de Confirmación**: Botón azul brillante de ancho completo con la etiqueta *"Crear Cuenta"* y una flecha apuntando a la derecha.
    *   **Enlace Inferior**: Texto de redirección *¿Ya tienes una cuenta?* con el enlace en azul subrayado *Ingresa aquí*.

---

### 2.3 Panel de Notificaciones
Este panel lateral derecho despliega las notificaciones importantes y alertas operativas recibidas por el usuario.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03.jpeg]

*   **Descripción del Diseño**: Menú lateral deslizable de color gris oscuro translúcido que superpone la pantalla de fondo.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Cabecera del Panel**: Muestra el título *"Notificaciones"* en texto blanco y negrita al centro, y un botón circular gris con una cruz (X) en el extremo derecho para cerrar el panel.
    *   **Icono Central**: Símbolo grande de inicio de sesión (flecha entrando a una caja) que se muestra de forma predeterminada cuando el sistema detecta que el usuario no se ha autenticado.
    *   **Aviso de Autenticación**: Texto centrado que reza *"Inicia sesión para ver tus notificaciones"*.
    *   **Botón de Acción Directa**: Botón azul redondeado con el texto *"Iniciar Sesión"*.

---

## SECCIÓN 3: PANTALLA PRINCIPAL (HOME) Y ESTRUCTURA DE NAVEGACIÓN

Esta sección describe las pantallas principales de navegación general del sistema y los paneles de parametrización visual.

### 3.1 Menú Lateral Desplegable (Sidebar) y Accesibilidad Centralizada
El Sidebar es el centro de control de navegación y personalización de la aplicación móvil.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.02 (2).jpeg]

*   **Descripción del Diseño**: Panel deslizable izquierdo con fondo gris oscuro oscuro y tarjetas de botones ordenadas verticalmente con esquinas redondeadas.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Cabecera de Menú**: Título *"Menú"* en blanco y subtítulo *"Navegación Principal"* en gris. Botón circular (X) para cerrar.
    *   **Botones de Navegación**: Tarjetas oscuras con iconos blancos a la izquierda y flechas cheurones (>) a la derecha para acceder a *Inicio*, *Flota*, *Explorar* y *Mis Viajes*.
    *   **Sección de Configuración**: Tarjeta colapsable expandida en esta vista. Contiene:
        *   **Idioma**: Icono de traducción, texto *"Español"* y un icono de actualización azul para rotar el idioma (Español, Inglés, Japonés).
        *   **Daltonismo**: Icono de ojo, texto *"Visión Normal"* e icono de actualización azul. Permite rotar entre los esquemas de color: *Visión Normal* (esquema estándar de la marca), *Protanopía* (cambia rojos por naranja/amarillo), *Tritanopía* (cambia azul corporativo por rojo vibrante) y *Acromatopsia* (escala de grises de alto contraste).
        *   **Tema**: Icono de engranaje, texto *"Tema Sistema"* e icono de actualización azul.
        *   **AstraBot**: Icono de chat, etiqueta *"AstraBot (IA)"* y estado *"Oculto (Inactivo)"* (o Visible). Controla la visualización del asistente de IA.
        *   **Vibración Táctil**: Icono de chip/procesador, etiqueta *"Vibración Táctil"* y un switch deslizante de color verde (indicando que la háptica está activada).
    *   **Botón de Entrada**: En la parte inferior, botón *"Ingresar"* con icono de login.

---

### 3.2 Pantalla de Flota Comercial
Muestra el catálogo interactivo de aeronaves activas en el servicio.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.02 (3).jpeg]

*   **Descripción del Diseño**: Estructura de tarjetas de desplazamiento vertical con fondo negro.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Cabecera del Navbar**: Título *"Nuestra Flota"*. Selector de tamaño de letra en el centro (`A-`, `A`, `A+`). Botón de notificaciones en la derecha con un punto rojo.
    *   **Slogan**: Texto *"Ingeniería de vanguardia para tu confort."* en color gris.
    *   **Panel de Estadísticas**: Tres bloques en paralelo:
        *   **6 AERONAVES**
        *   **4.5 AÑOS PROM.** (Edad promedio de los aviones)
        *   **WI-FI** (con icono de ondas inalámbricas)
    *   **Tarjetas de Aeronave**:
        *   **Imagen**: Fotografía del avión en pista. Badge verde en la esquina superior derecha que dice *"EN SERVICIO"*.
        *   **Fabricante y Modelo**: Texto *"BOEING"* en azul y *"Boeing 737-800"* en texto grande blanco.
        *   **Identificador**: Placa alfanumérica *"HC-WF001"* en una caja gris a la derecha.
        *   **Capacidad**: Indicadores *"160 Pax"* (icono de usuarios) y *"12 Business"* (icono de maletín ejecutivo).

---

### 3.3 Exploración de Rutas y Pie de Página (Footer)
Sección inferior del Home destinada a la atracción de clientes mediante precios bajos y enlaces informativos corporativos.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03 (1).jpeg]

*   **Descripción del Diseño**: Carrusel de imágenes horizontales seguido de un menú estructurado con fondo gris oscuro.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Rutas Destacadas**: Título principal blanco. Carrusel con tarjetas:
        *   *Guayaquil*: Código `UIO -> GYE`, precio destacado de *desde $68*.
        *   *Quito*: Código `GYE -> UIO`.
    *   **Estructura del Footer**: Dividido en dos columnas principales:
        *   **COMPAÑÍA**: Enlaces a *Sobre Nosotros*, *Nuestra Flota*, *Sostenibilidad*, y *Carreras*.
        *   **SOPORTE**: Enlaces a *Centro de Ayuda*, *Estado de Vuelo*, *Contáctanos*, y *Reclamos*.
    *   **Barra del Sistema**: Controles nativos inferiores del móvil (tres botones estándar: Atrás, Inicio, Apps).

---

### 3.4 Pantalla de Inicio (Home) - Punto de Partida Operativo
Esta pantalla representa la interfaz base desde donde el usuario inicia cualquier consulta de vuelos en el sistema.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.02 (1).jpeg]

*   **Descripción del Diseño**: Caja de búsqueda centralizada superpuesta a un fondo de cielo azul con nubes.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Título de Bienvenida**: *"¡Bienvenido a AstraWings!"* en texto blanco gigante y subtítulo *"¿A dónde viajas?"* en color blanco.
    *   **Widget de Búsqueda**:
        *   **Selectores de Trayecto**: Dos pestañas redondeadas: *"Ida y Vuelta"* (seleccionada en azul) y *"Solo Ida"* (en color negro).
        *   **Campos de Origen y Destino**:
            *   *DESDE*: Icono de avión despegando y texto *"Seleccionar"*.
            *   *HACIA*: Icono de pin de ubicación y texto *"Seleccionar"*.
        *   **Fecha de Salida**: Icono de calendario y fecha *"10 Jun 2026"*.
        *   **Botón de Consulta**: Botón azul brillante *"Buscar"* con icono de lupa.
    *   **Calendario Inferior**: Título *"Calendario de Vuelos"* y subtítulo *"Tus próximos viajes programados"*.

---

### 3.5 Hub de Innovación y Promociones
Sección media de la pantalla de inicio que conecta al usuario con servicios avanzados del sistema.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03 (2).jpeg]

*   **Descripción del Diseño**: Tarjetas informativas con iconos redondeados y cupones promocionales destacados.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Ecosistema Inteligente (El Futuro del Viaje - Hub X)**:
        *   *Tarjeta AstraWings X Hub*: Icono circular morado con una letra **X** en el centro. Texto descriptivo *"Explora Split & Fly, Búsqueda por Mood, Protección de Tarifa y Copiloto Inteligente."* con un cheurón de avance a la derecha.
    *   **Promociones Destacadas**:
        *   *Cupones*: Tarjetas de descuento de arrastre horizontal:
            *   **Bienvenida 10%**: Texto descriptivo *"10% de descuento en tu primer vuelo"* y botón con el código de cupón *"WELCOME10"*.
            *   **Descuento VIP**: Cupón *"VIP15"*.

---

## SECCIÓN 4: FLUJO COMPLETO DE RESERVA DE VUELOS (PROCESO SECUENCIAL)

Este apartado documenta de manera estricta el flujo de pantallas que el usuario debe completar para realizar una reserva.

### 4.1 Fase 1: Explorar Vuelos y Filtros Avanzados
Pantalla donde se listan todos los vuelos activos del servidor que cumplen con los filtros del usuario.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03 (3).jpeg]

*   **Descripción del Diseño**: Interfaz de listado con un panel de filtros superior colapsable y tarjetas de vuelos con imágenes de fondo.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Botón de Filtros**: Ubicado arriba a la derecha en azul con icono de barras de ajuste y la etiqueta *"Filtros"*.
    *   **Campos de Filtros de Búsqueda**:
        *   *Origen y Destino*: Selectores dropdown *"Cualq..."* con iconos de avión y localización.
        *   *Fecha de Vuelo*: Selector con la fecha actual.
        *   *Precio Máximo ($)*: Input de texto con el placeholder *"Ej: 600"*.
        *   *Acciones*: Botón de contorno gris *"Resetear"* y botón azul *"Buscar"*.
        *   *Contador de Resultados*: Texto *"334 vuelos encontrados"*.
    *   **Tarjeta de Vuelo Comercial**:
        *   *Imagen de Fondo*: Vista aérea de la ciudad de destino.
        *   *Badge de Cabina*: Etiqueta rectangular *"ECONOMY"* en la esquina superior izquierda.
        *   *Caja de Precio*: Precio del vuelo *"$106.2"* en color azul en la esquina derecha de la imagen.
        *   *Ciudades*: Códigos IATA *"UIO"* (Quito) y *"GYE"* (Guayaquil) con un avión en medio.
        *   *Salida*: Fecha y hora *"7 jul, 5:15"*.
        *   *Botón de Selección*: Botón blanco *"SELECCIONAR"*.

---

### 4.2 Fase 2: Configuración de Pasajeros e Itinerario
Pantalla de transición para confirmar el volumen de viajeros y definir vuelos de retorno.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03 (4).jpeg]

*   **Descripción del Diseño**: Estructura de tarjetas de configuración sobre fondo negro.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Selectores de Pasajeros**: Tres bloques redondeados con contadores:
        *   **ADULTOS (12+ años)**: Contador establecido en `1` con botones `-` y `+`.
        *   **NIÑOS (2-11 años)**: Contador en `0`.
        *   **BEBÉS (En regazo)**: Contador en `0`.
    *   **Tarjeta de Solo Ida**:
        *   Texto *"Solo Ida. Viaja sin preocupaciones, solo el vuelo de ida. Salida: martes, 7 de julio"*.
        *   Botón de confirmación de ancho completo *"CONTINUAR SOLO IDA"*.
    *   **Tarjeta de Regreso (Añadir Regreso)**:
        *   Texto *"Completa tu itinerario con un vuelo de vuelta."*.
        *   Campo de entrada *"dd/mm/aaaa"* con icono de calendario.
        *   Botón gris inactivo *"BUSCAR VUELTA"*.

---

### 4.3 Fase 3: Asignación de Asiento (Mapa de Asientos)
Representación interactiva en 2D de la cabina del avión para la asignación física de asientos.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.03 (5).jpeg]

*   **Descripción del Diseño**: Plano técnico esquemático del fuselaje del avión en color blanco con botones de asientos individuales.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Navbar**: Título *"Quito -> Guayaquil. Vuelo de Ida"*. Indicador de pasajero actual *"1/1"* (viajero 1 de 1 total).
    *   **Caja de Leyendas (Leyenda del Mapa)**:
        *   *Libre*: Borde gris redondeado con letra interior (A, B, C, D, E, F).
        *   *Ocupado*: Fondo azul grisáceo liso. No seleccionable.
        *   *Tuyo*: Botón relleno de azul brillante.
    *   **Mapa de Cabina**:
        *   Distribución de asientos: Seis columnas (A, B, C a la izquierda, D, E, F a la derecha) separadas por un pasillo central donde se listan las filas (filas 15 a 23 visibles).
        *   *Selección*: Asiento **19B** está resaltado en color azul sólido.
    *   **Panel de Precio Estimado**: Texto inferior *"Total Estimado para 1 pasajeros: $95.58"*.
    *   **Botón de Avance**: Botón blanco *"Confirmar Asientos"* con flecha.

---

### 4.4 Fase 4: Registro de Información de Pasajeros
Formulario detallado de información biográfica del pasajero para el registro ante las aerolíneas.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04.jpeg]

*   **Descripción del Diseño**: Bloques de datos organizados verticalmente con placeholders y campos de selección.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Navbar**: Título *"Información de Pasajeros"*.
    *   **Tarjeta Pasajero 1**: Encabezado *"PASAJERO 1"* con un badge verde que dice *"PRINCIPAL"*.
    *   **Campos del Formulario**:
        *   *Título*: Caja desplegable configurada en *"Sr. (Mr)"*.
        *   *Género*: Caja desplegable configurada en *"Masculino"*.
        *   *Nombres*: Input de texto *"Ej: Juan Andrés"*.
        *   *Apellidos*: Input de texto *"Ej: Pérez García"*.
        *   *Fecha de Nacimiento*: Caja con icono de calendario y valor *"01 Ene 2000"*.
        *   *Nacionalidad*: Selector desplegable que muestra la bandera de Ecuador y el texto *"Ecuador"*.
    *   **Sección Documento de Identidad**:
        *   *Tipo Doc*: Dropdown *"Pasaporte"*.
        *   *Número de Documento*: Input *"Ej: A1234567"*.
        *   *Fecha de Vencimiento*: Caja con icono de calendario y fecha *"10 Jun 2026"*.
    *   **Precios**: Texto inferior *"Total a Pagar (Incluye vuelo y asientos): $95.58"*.
    *   **Botón Final de Flujo de Datos**: Botón blanco redondeado *"CONFIRMAR Y RESERVAR"* con icono de checkmark.

---

## SECCIÓN 5: GESTIÓN DE VIAJES Y COMPROBANTES (PUNTO FINAL DEL FLUJO)

Esta sección cubre las pantallas de post-venta, consulta de itinerarios activos y emisión de tarjetas de embarque digitales.

### 5.1 Consulta de Reservas Activas (Mis Viajes)
Pantalla que centraliza el estado de las compras del usuario y permite acceder a facturas y boarding passes.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04 (1).jpeg]

*   **Descripción del Diseño**: Listado vertical de tarjetas de vuelos sobre fondo negro.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Navbar**: Título *"Mis Viajes"*. Botón de refresco circular a la derecha. Selector de tamaño de letra en el centro.
    *   **Tarjeta de Reserva Activa (Caso Cuenca - Guayaquil)**:
        *   *Cabecera*: Logotipo de avión azul y nombre *"AstraWings"*. Badge verde de estado *"CONFIRMADO"*.
        *   *Ruta*: Código IATA *"CUE"* (Cuenca) en tamaño grande a la izquierda, y *"GYE"* (Guayaquil) a la derecha, con un avión azul y el texto *"Directo"* en medio.
        *   *Fila de Datos*: Tres columnas:
            *   **FECHA**: *03 feb 2026*
            *   **RESERVA**: Código alfanumérico *YQF74H*
            *   **TOTAL**: *110.88*
        *   *Botones de Acción*:
            *   *Factura*: Botón azul oscuro con icono de página. Da acceso al invoice detallado.
            *   *Abordaje*: Botón blanco con icono de QR. Abre la tarjeta de embarque física.

---

### 5.2 Tarjeta de Embarque Dinámica (Boarding Pass) - Punto de Salida Final
El Boarding Pass representa el punto final físico del flujo de la aplicación. Es la pantalla que se escanea en el aeropuerto.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04 (4).jpeg]

*   **Descripción del Diseño**: Tarjeta flotante de color gris oscuro con bordes recortados en los laterales y una cabecera azul brillante.
*   **Análisis Detallado de Elementos Visuales**:
    *   **Cabecera de Tarjeta**: Logotipo de AstraWings e identificador *"FLIGHT WF324"* en blanco sobre fondo azul.
    *   **Ruta Aérea**: Códigos grandes *"CUE"* y *"GYE"* con el avión y el texto *"NON-STOP"* en el centro.
    *   **Detalles del Vuelo**: Cuatro campos alineados en una cuadrícula:
        *   *DATE*: *FEB 03*
        *   *BOARDING*: *08:30 AM* (en texto azul brillante de alta visibilidad)
        *   *GATE*: *G-14* (Puerta de abordaje)
        *   *SEAT*: *12A* (Asiento seleccionado)
    *   **Código QR**: Imagen de código QR centrado y de alto contraste.
    *   **Instrucciones**: Texto en gris *"Escanea este código en la puerta"*.
    *   **Referencia de Reserva**: Código *"YQF74H"* impreso arriba de una barra gris.
    *   **Cierre**: Botón gris oscuro *"Cerrar"*.

---

## SECCIÓN 6: SPLIT & FLY (COLABORACIÓN SOCIAL Y CHATBOT DE IA)

En esta sección se detalla el funcionamiento del módulo colaborativo de Split & Fly, el hub AstraWings X y el chatbot global.

### 6.1 Portal AstraWings X Hub
Pantalla de acceso a herramientas experimentales e innovadoras de búsqueda y reserva.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04 (2).jpeg]
[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04 (3).jpeg]

*   **Análisis Detallado de Tarjetas**:
    *   **Bloque 1 (Social y Colaborativo)**: Tarjeta azul con icono de grupo *"Split & Fly"* con la descripción *"Salas de reserva colaborativas en tiempo real. Voten por vuelos y dividan los pagos automáticamente en grupo."* y un banner inferior que dice *"3 usuarios activos ahora"*.
    *   **Bloque 2 (Búsqueda Inteligente - Mood)**: Tarjeta con icono de estrellas doradas *"Asistente de Viaje AI"*. Caja inferior con el placeholder *"Inicia la conversación. Pregúntame sobre cualquier destino o presupuesto..."*.
    *   **Bloque 3 (Transparencia Radical)**: Tarjeta verde con icono de escudo *"Transparencia Radical"*. Caja de *"Modo Clean Search"* con un switch deslizante de activación en color blanco. Caja inferior verde *"Protección de Tarifa Activa"* con el texto de ahorro *"124 ahorrados este año"*.
    *   **Bloque 4 (Copiloto Inteligente)**: Tarjeta morada con icono de brújula *"Copiloto Inteligente"* y detalles de tiempo de caminata *"12 min"*.

---

### 6.2 Conexión a Salas Compartidas de Split & Fly
Pantalla de acceso para inicializar o unirse a un grupo de pago compartido.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.04 (5).jpeg]

*   **Análisis Detallado de Elementos Visuales**:
    *   **Título Principal**: *"Viajes en Grupo"* y descripción del módulo.
    *   **Botón de Creación**: Botón azul grande con un icono de suma (+) y el texto *"Crear una Sala de Grupo"*.
    *   **Sección de Unión**:
        *   Input de Código: Caja de texto gris con icono de teclado numérico y el placeholder *"Ingresa el Código de [Sala]"*.
        *   Botón de envío: Botón gris *"Unirse a Sala ->"*.
    *   **Servidor Activo**: Caja con icono de base de datos y la dirección del WebSocket *"astrawings-splitfly-server.onrender.com"*.

---

### 6.3 Gestión de la Sala Colaborativa (Votos y Chat)
Interfaz interna de la sala compartida donde interactúan los pasajeros conectados.

[IMAGE: WhatsApp Image 2026-06-10 at 07.30.05.jpeg]
[IMAGE: WhatsApp Image 2026-06-10 at 07.30.05 (1).jpeg]

*   **Análisis Detallado de Elementos Visuales**:
    *   **Navbar de la Sala**: Muestra el ID de la sala activa (Ej: *"Sala: 8JPJPD"*). Botón de retroceso *"Atrás"*. Indicador de usuarios conectados *"1 conectados"*.
    *   **Miembros Conectados**: Círculo azul con las iniciales *"SC"* y el nombre abajo *"Sebastian Cruz"*.
    *   **Vuelos Propuestos**: Tarjetas de vuelos recomendados por los integrantes:
        *   *Propuesta 1*: Vuelo *"AstraWings WF121"*, ruta `UIO -> GYE`, precio `$106.2`. Botón azul de *"Votar"* con icono de pulgar arriba.
        *   *Propuesta 2*: Vuelo *"AstraWings WF131"*, ruta `UIO -> CUE`, precio `$95.2`.
    *   **Botón Proponer Vuelo**: Caja punteada azul *"Proponer Vuelo Real"* con un signo (+).
    *   **Chat de la Sala**: Ventana de mensajes con la etiqueta *"No hay mensajes en esta sala aún. ¡Escribe un saludo para tus compañeros de viaje!"*. Input inferior *"Escribe un mensaje..."* y botón azul circular con un icono de avión de papel para enviar.
    *   **Actividad en Vivo**: Caja inferior que muestra logs del sistema como *"Room 8JPJPD created"*.
    *   **Panel de Pago (Split Payment)**: Banner inferior con la pregunta *"¿Listos para reservar? Proceder al Pago Dividido"* y el botón azul brillante *"Pagar ->"*.

---

### 6.4 Funcionalidades del Chatbot AstraBot
**AstraBot** es el copiloto inteligente integrado de manera global en la aplicación móvil:

*   **Activación**: Se invoca presionando el botón flotante circular ubicado en la esquina inferior derecha. Si deseas ocultarlo, puedes hacerlo directamente desde el panel de ajustes en el Sidebar (*AstraBot -> Oculto*).
*   **Capacidades Operativas**:
    1.  **Consulta de Equipajes**: Responde preguntas sobre dimensiones y maletas permitidas por tipo de tarifa (Ej: *"¿Puedo llevar equipaje de bodega con la tarifa Standard?"*).
    2.  **Estado de Vuelos**: Conecta con los microservicios para consultar retrasos o puertas de abordaje.
    3.  **Búsqueda conversacional por estado de ánimo (Mood Search)**: Procesa frases naturales como *"Quiero ir a la playa con $200"* y sugiere itinerarios basados únicamente en los vuelos disponibles reales, evitando redirecciones a buscadores externos.
    4.  **Soporte Multi-idioma**: Las respuestas del chatbot se traducen y adaptan automáticamente al idioma activo de la aplicación (Español, Inglés o Japonés).
