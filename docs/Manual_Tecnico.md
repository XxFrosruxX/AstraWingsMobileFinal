# PROYECTO DE FIN DE CARRERA: INGENIERÍA DE SISTEMAS
## MANUAL TÉCNICO Y ARQUITECTURA DE SISTEMAS DE ASTRAWINGS
### Documento de Especificación Tecnológica, Flujo de Datos y Código de Backend/Frontend

---

## ÍNDICE GENERAL

*   **SECCIÓN 1: INTRODUCCIÓN Y ARQUITECTURA DE SOFTWARE**
    *   1.1 Arquitectura del Sistema
    *   1.2 Lenguajes de Programación y Tecnologías
    *   1.3 Base de Datos (SQL Server en SmarterASP)
    *   1.4 Servidor de Coordinación Grupal (Render)
*   **SECCIÓN 2: ARQUITECTURA DE MICROSERVICIOS BACKEND (.NET CORE)**
    *   2.1 Endpoints del Sistema y Rutas del API Gateway
    *   2.2 Interoperabilidad de Payloads (Angular y C#)
*   **SECCIÓN 3: DESARROLLO DEL FRONTEND (REACT NATIVE & EXPO)**
    *   3.1 Estructura del Repositorio Móvil
    *   3.2 Cliente HTTP e Interceptor de Autenticación (`apiClient.ts`)
    *   3.3 Interceptor de Caché Local Inteligente (`cacheInterceptor.ts`)
    *   3.4 Gestión de Accesibilidad y Contexto de Temas (`ThemeContext.tsx`)
*   **SECCIÓN 4: SERVIDOR DE TIEMPO REAL SPLIT & FLY (NODE.JS & SOCKET.IO)**
    *   4.1 Lógica y Sincronización de Estados de Sala
    *   4.2 Código Fuente Completo del Servidor (`index.js`)
*   **SECCIÓN 5: INTEGRACIÓN DE IA Y CHATBOT (ASTRABOT & GEMINI API)**
    *   5.1 Arquitectura de Consulta del Chatbot
*   **SECCIÓN 6: COMPILACIÓN, DESPLIEGUE Y PRODUCCIÓN**
    *   6.1 Generación del Archivo de Distribución APK
    *   6.2 Configuración del Entorno de Producción

---

## SECCIÓN 1: INTRODUCCIÓN Y ARQUITECTURA DE SOFTWARE

El sistema **AstraWings** ha sido diseñado bajo una arquitectura desacoplada de n-capas orientada a servicios, garantizando tolerancia a fallos, portabilidad nativa y alta disponibilidad.

### 1.1 Arquitectura del Sistema
La arquitectura general consta de tres componentes fundamentales:
1.  **Capa de Presentación (Frontend Móvil)**: Aplicación móvil nativa universal desarrollada en **React Native** con el CLI de **Expo** y tipado estático seguro en **TypeScript**.
2.  **Capa de Negocio (Backend de Microservicios)**: APIs RESTful construidas con el lenguaje de programación **C#** y la plataforma **.NET Core**. Se encargan del procesamiento lógico, seguridad (JWT) e integridad transaccional.
3.  **Capa de Persistencia (Base de Datos)**: Servidor de base de datos relacional **Microsoft SQL Server** alojado en la infraestructura de SmarterASP.net ( Monster SQL ).
4.  **Capa de Coordinación en Tiempo Real**: Servidor de sockets interactivo basado en **Node.js** y **Socket.io** alojado en la nube de **Render**.

```mermaid
graph TD
    A[AstraWings Mobile App - React Native] -->|Consumo RESTful HTTPS| B[API Gateway - runasp.net]
    B --> C[Microservicios C# .NET Core]
    C -->|Persistencia SQL ADO.NET/EF| D[Microsoft SQL Server - SmarterASP]
    A -->|WebSocket Protocol ws/wss| E[Split & Fly Server - Node.js Render]
    E -->|Sembrado inicial GET| B
```

### 1.2 Lenguajes de Programación y Tecnologías
*   **Frontend**: TypeScript 5.9, React Native 0.81, Expo SDK 54, Axios (HTTP Client), AsyncStorage (Persistencia local), React i18next (Traducción), Reanimated 4 (Animaciones).
*   **Backend**: C# 12, .NET 8.0 Core, Entity Framework Core, JWT Bearer Auth.
*   **Servidor de Sockets**: Node.js, Express, Socket.io 4.

### 1.3 Base de Datos (SQL Server en SmarterASP)
El motor relacional elegido es **Microsoft SQL Server**, alojado remotamente en los servidores de SmarterASP (Monster SQL). Esta base de datos almacena el esquema físico compuesto por las siguientes tablas principales:
*   `Users`: Almacena el hash de contraseñas, datos biográficos y roles (Usuario / Administrador).
*   `Flights`: Catálogo de vuelos activos, horarios de salida/llegada, precios y aeronaves asociadas.
*   `Reservations`: Reservas registradas en el sistema junto con el código alfanumérico único de 6 caracteres.
*   `Seats`: Estado físico de ocupación de la cabina (Asiento, Fila, Estado).
*   `Passengers`: Datos de identificación, pasaportes y preferencias de cada viajero.

### 1.4 Servidor de Coordinación Grupal (Render)
El módulo interactivo de Split & Fly requiere un servidor de baja latencia con comunicación bidireccional. Para ello, se desarrolló un servidor en **Node.js** utilizando **Socket.io**, desplegado en la plataforma **Render** (`wings-splitfly-server.onrender.com`). Este servidor mantiene en memoria el estado dinámico de las salas compartidas y se comunica asíncronamente con el API de .NET para el sembrado inicial de propuestas de vuelos reales.

---

## SECCIÓN 2: ARQUITECTURA DE MICROSERVICIOS BACKEND (.NET CORE)

El backend de AstraWings expone servicios a través de un gateway unificado.

### 2.1 Endpoints del Sistema y Rutas del API Gateway
La configuración del direccionamiento (`apiConfig.ts`) mapea los siguientes microservicios de producción:
*   **Gateway Central**: `https://apigatewaya.runasp.net/api/v1`
*   **Servicio de Autenticación**: `https://apiidentitya.runasp.net/api/v1/auth`
*   **Servicio de Consulta de Vuelos**: `https://apiflight.runasp.net/api/v1`
*   **Servicio de Reservas**: `https://apireservationa.runasp.net/api/v1`
*   **Servicio de Promociones**: `https://apipromotiona.runasp.net/api/v1`
*   **Servicio de Búsquedas**: `https://apisearcha.runasp.net/api/v1`
*   **Servicio de Facturación**: `https://apibillinga.runasp.net/api/v1`
*   **Pasarela de Pago (Mibanca)**: `http://mibanca.runasp.net/api/Transacciones`

### 2.2 Interoperabilidad de Payloads (Angular y C#)
Debido a la necesidad de interoperabilidad con clientes legados desarrollados en Angular (lowerCamelCase) y el backend C# nativo (PascalCase), las llamadas a las APIs de AstraWings aceptan payloads flexibles. Por ejemplo, al crear una reserva:
```typescript
export interface ApiCreateReservationRequest {
  flightId: number;      
  holdId: string;        
  contactEmail: string;  
  userId?: number | null;
  TotalAmount?: number;     // Modelo PascalCase C#
  precioTotal?: number;     // Modelo lowerCamelCase Angular/Español
  passengers: ApiPassengerRequest[];
  pasajeros?: ApiPassengerRequest[];
}
```

---

## SECCIÓN 3: DESARROLLO DEL FRONTEND (REACT NATIVE & EXPO)

Esta sección expone los archivos clave de infraestructura del cliente móvil.

### 3.1 Estructura del Repositorio Móvil
El código fuente móvil se estructura modularmente bajo la raíz `/src` para separar la lógica de red (`api/`), la presentación visual (`screens/` y `components/`) y el estado global (`context/`).

### 3.2 Cliente HTTP e Interceptor de Autenticación (`apiClient.ts`)
Este archivo configura la instancia base de Axios, inyectando dinámicamente el token Bearer JWT recuperado de `AsyncStorage` en cada petición HTTP saliente:

```typescript
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../config/apiConfig';
import { applyCacheInterceptor } from './cacheInterceptor';

const apiClient = axios.create({
  baseURL: API_CONFIG.gateway, 
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': 'AstraWingsMobile/1.0.0 (Android)',
  },
  timeout: 30000,
});

// Aplicación de caché inteligente
applyCacheInterceptor(apiClient);

// Interceptor de Solicitudes: Inyección de JWT
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log(`LOG [ENVIANDO] Enviando ${config.method?.toUpperCase()} a: ${config.url}`);
      }
    } catch (error) {
      console.error('LOG [ERROR] Error recuperando token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export { apiClient };
```

---

### 3.3 Interceptor de Caché Local Inteligente (`cacheInterceptor.ts`)
Para mitigar la latencia y permitir el acceso offline a datos estáticos, el interceptor de caché local almacena temporalmente las respuestas de peticiones `GET` en `AsyncStorage`, excluyendo de manera estricta los datos volátiles de vuelos, asientos y reservas:

```typescript
import { AxiosInstance } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_TTL = 5 * 60 * 1000; // Tiempo de vida: 5 minutos

export const applyCacheInterceptor = (apiClient: AxiosInstance) => {
  apiClient.interceptors.request.use(async (config) => {
    if (config.method?.toLowerCase() === 'get') {
      const url = config.url || '';
      
      // Exclusiones: Datos operacionales en tiempo real
      if (url.includes('/flights') || url.includes('/Reservations') || url.includes('/Holds')) {
        return config;
      }

      const cacheKey = `http_cache_${config.url}`;
      try {
        const cachedStr = await AsyncStorage.getItem(cacheKey);
        if (cachedStr) {
          const cachedData = JSON.parse(cachedStr);
          const now = new Date().getTime();
          if (now - cachedData.timestamp < CACHE_TTL) {
            console.log(`LOG [CACHE] Servido desde Caché Inteligente: ${config.url}`);
            config.adapter = (async () => {
              return {
                data: cachedData.data,
                status: 200,
                statusText: 'OK',
                headers: {},
                config: config,
                request: {}
              };
            }) as any;
          } else {
             await AsyncStorage.removeItem(cacheKey);
          }
        }
      } catch (e) {
        console.error('Error reading cache:', e);
      }
    }
    return config;
  });

  apiClient.interceptors.response.use(async (response) => {
    const url = response.config.url || '';
    if (url.includes('/flights') || url.includes('/Reservations') || url.includes('/Holds')) {
      return response;
    }

    if (response.config.method?.toLowerCase() === 'get' && response.status === 200) {
      const cacheKey = `http_cache_${response.config.url}`;
      try {
        const cacheData = {
          data: response.data,
          timestamp: new Date().getTime(),
        };
        await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
      } catch (e) {
        console.error('Error saving cache:', e);
      }
    }
    return response;
  });
};
```

---

### 3.4 Gestión de Accesibilidad y Contexto de Temas (`ThemeContext.tsx`)
AstraWings implementa un robusto contexto de temas y accesibilidad que recalcula colores y fuentes de forma reactiva. En particular, la configuración de daltonismo sobreescribe las variables cromáticas principales de la app:

```typescript
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useColorScheme, LayoutAnimation } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, ColorblindModeType, ColorblindOverrides } from '../../constants/theme';

interface ThemeContextProps {
  mode: 'system' | 'light' | 'dark';
  isDark: boolean;
  colors: typeof Colors.light;
  colorblindMode: ColorblindModeType;
  textSizeMultiplier: number;
  setMode: (mode: 'system' | 'light' | 'dark') => void;
  setColorblindMode: (mode: ColorblindModeType) => void;
  setTextSizeMultiplier: (multiplier: number) => void;
}

const ThemeContext = createContext<ThemeContextProps>({} as any);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [mode, setModeState] = useState<'system' | 'light' | 'dark'>('system');
  const [colorblindMode, setColorblindModeState] = useState<ColorblindModeType>('none');
  const [textSizeMultiplier, setTextSizeMultiplierState] = useState<number>(1);

  // Computación de colores adaptados
  const systemColorScheme = useColorScheme();
  const isDark = mode === 'system' ? systemColorScheme === 'dark' : mode === 'dark';
  
  // Esquema de colores base
  let currentColors = isDark ? Colors.dark : Colors.light;

  // Aplicación de sobreescritura de daltonismo
  if (colorblindMode !== 'none' && ColorblindOverrides[colorblindMode]) {
    const overrides = ColorblindOverrides[colorblindMode][isDark ? 'dark' : 'light'];
    currentColors = { ...currentColors, ...overrides };
  }

  const setTextSizeMultiplier = async (newMultiplier: number) => {
    // Transición suave de ampliación de tipografía
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setTextSizeMultiplierState(newMultiplier);
    await AsyncStorage.setItem('@AstraWings_TextSize', newMultiplier.toString());
  };

  return (
    <ThemeContext.Provider value={{
      mode, isDark, colors: currentColors, colorblindMode, textSizeMultiplier,
      setMode: setModeState,
      setColorblindMode: setColorblindModeState,
      setTextSizeMultiplier
    }}>
      {children}
    </ThemeContext.Provider>
  );
};
```

---

## SECCIÓN 4: SERVIDOR DE TIEMPO REAL SPLIT & FLY (NODE.JS & SOCKET.IO)

El servidor grupal coordina las sesiones WebSockets en tiempo real conectándose asíncronamente con los microservicios en C#.

### 4.1 Lógica y Sincronización de Estados de Sala
El servidor gestiona un estado en memoria para las salas (`rooms`). Cuando un cliente crea una sala, el servidor realiza un fetch inicial asíncrono a la API REST de vuelos de C# para sembrar los primeros vuelos sugeridos en el lobby de votación.

### 4.2 Código Fuente Completo del Servidor (`splitfly-server/index.js`)
A continuación, se detalla el código operativo del servidor Node.js alojado en Render:

```javascript
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const rooms = {};

const DEFAULT_PROPOSALS = [
  { id: 'p1', flightNumber: 'AW-102', airline: 'AstraWings', price: 450, departure: '10:00 AM', arrival: '12:30 PM', votes: [], flightId: 1, originCity: 'Bogotá', originCode: 'BOG', destinationCity: 'New York', destinationCode: 'JFK' },
  { id: 'p2', flightNumber: 'AW-405', airline: 'AstraWings', price: 380, departure: '02:15 PM', arrival: '04:45 PM', votes: [], flightId: 2, originCity: 'Bogotá', originCode: 'BOG', destinationCity: 'Miami', destinationCode: 'MIA' }
];

function addActivity(roomId, msg) {
  if (rooms[roomId]) {
    rooms[roomId].activityFeed = [msg, ...rooms[roomId].activityFeed].slice(0, 10);
    io.to(roomId).emit('update_activity', rooms[roomId].activityFeed);
  }
}

function broadcastRoomState(roomId) {
  if (rooms[roomId]) {
    io.to(roomId).emit('room_state', {
      participants: rooms[roomId].participants,
      proposals: rooms[roomId].proposals,
      activityFeed: rooms[roomId].activityFeed,
      chatMessages: rooms[roomId].chatMessages || [],
      timeLeft: rooms[roomId].timeLeft
    });
  }
}

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join_room', ({ roomId, user }) => {
    socket.join(roomId);
    socket.roomId = roomId;
    socket.userId = user.id;

    if (!rooms[roomId]) {
      rooms[roomId] = {
        id: roomId,
        participants: [],
        proposals: [],
        activityFeed: [`Room ${roomId} created.`],
        chatMessages: [],
        timeLeft: 24 * 60 * 60,
        timerInterval: null
      };

      // Consulta asíncrona a la API REST de vuelos en C#
      fetch('https://apiflight.runasp.net/api/v1/flights?page=1&limit=10')
        .then(res => res.json())
        .then(data => {
          let flightsList = Array.isArray(data) ? data : (data.data || []);
          if (flightsList.length > 0) {
            rooms[roomId].proposals = flightsList.slice(0, 3).map((f, idx) => ({
              id: `p_${f.id || idx}`,
              flightNumber: f.flightNumber || `AW-${100 + idx}`,
              airline: 'AstraWings',
              price: f.priceEconomy || 250,
              departure: f.departureTime ? new Date(f.departureTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00 AM',
              arrival: f.arrivalTime ? new Date(f.arrivalTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '12:30 PM',
              votes: [],
              flightId: f.id,
              originCity: f.origin?.city || 'Bogotá',
              originCode: f.origin?.iataCode || 'BOG',
              destinationCity: f.destination?.city || 'New York',
              destinationCode: f.destination?.iataCode || 'JFK'
            }));
          } else {
            rooms[roomId].proposals = JSON.parse(JSON.stringify(DEFAULT_PROPOSALS));
          }
          broadcastRoomState(roomId);
        })
        .catch(err => {
          console.error("Error sembrando propuestas del API de vuelos:", err);
          rooms[roomId].proposals = JSON.parse(JSON.stringify(DEFAULT_PROPOSALS));
          broadcastRoomState(roomId);
        });
    }

    const existingP = rooms[roomId].participants.find(p => p.id === user.id);
    if (!existingP) {
      rooms[roomId].participants.push({ ...user, status: 'online' });
      addActivity(roomId, `${user.name} se unió a la sala`);
    } else {
      existingP.status = 'online';
    }
    broadcastRoomState(roomId);
  });

  socket.on('vote', ({ roomId, userId, proposalId }) => {
    if (!rooms[roomId]) return;
    rooms[roomId].proposals = rooms[roomId].proposals.map(p => {
      if (p.id === proposalId) {
        const hasVoted = p.votes.includes(userId);
        return {
          ...p,
          votes: hasVoted ? p.votes.filter(id => id !== userId) : [...p.votes, userId]
        };
      }
      return p;
    });
    broadcastRoomState(roomId);
  });

  socket.on('send_chat_message', ({ roomId, userId, message }) => {
    if (!rooms[roomId]) return;
    const user = rooms[roomId].participants.find(p => p.id === userId);
    if (!user) return;

    const chatMsg = {
      id: Math.random().toString(36).substring(2, 9),
      userId,
      userName: user.name,
      text: message,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    rooms[roomId].chatMessages = rooms[roomId].chatMessages || [];
    rooms[roomId].chatMessages.push(chatMsg);
    io.to(roomId).emit('new_chat_message', chatMsg);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Split & Fly Server running on port ${PORT}`);
});
```

---

## SECCIÓN 5: INTEGRACIÓN DE IA Y CHATBOT (ASTRABOT & GEMINI API)

El asistente inteligente interactúa localmente con el SDK de Google Generative AI para brindar soporte contextual y búsquedas basadas en el humor (mood).

### 5.1 Arquitectura de Consulta del Chatbot
El servicio `aiChatService.ts` expone el método `sendMoodMessage`. Este método inyecta en el prompt de la API de Gemini los datos crudos en formato string de las rutas comerciales y aeropuertos activos que la app móvil obtiene previamente desde la base de datos de .NET Core:

```typescript
// Fragmento ilustrativo de inyección de contexto
const systemInstruction = `
Eres AstraBot, el asistente inteligente de la aerolínea premium AstraWings.
Tu objetivo es sugerir destinos de viaje basándote EXCLUSIVAMENTE en las siguientes rutas de vuelo reales:
[VUELOS REALES]
${flightsListString}
[AEROPUERTOS REALES]
${airportsListString}
Analiza el estado de ánimo o presupuesto del usuario y recomiéndale el destino que más se adecue.
`;
```
Esto asegura que las sugerencias de la inteligencia artificial coincidan 100% con los registros reales de SQL Server, evitando alucinaciones de rutas inexistentes.

---

## SECCIÓN 6: COMPILACIÓN, DESPLIEGUE Y PRODUCCIÓN

Esta sección describe los pasos para compilar y desplegar los diferentes componentes del ecosistema AstraWings.

### 6.1 Generación del Archivo de Distribución APK (Android)
Una vez finalizado el código del Frontend en React Native, se utiliza EAS Build de Expo para empaquetar la aplicación en producción:
1.  **Configuración**: El archivo `eas.json` define el perfil de compilación:
    ```json
    {
      "build": {
        "production": {
          "android": {
            "buildType": "apk"
          }
        }
      }
    }
    ```
2.  **Compilación**: Ejecutar el comando en la terminal para iniciar el bundler en la nube de Expo:
    ```bash
    eas build --platform android --profile production
    ```
3.  **Resultado**: Genera el archivo descargable `astrawings.apk` listo para su distribución.

### 6.2 Configuración del Entorno de Producción
*   **Despliegue del Backend .NET**: Publicar el microservicio y subir los ejecutables mediante FTP/WebDeploy a SmarterASP.net.
*   **Despliegue de la Base de Datos**: Crear el esquema e insertar los datos iniciales de vuelos en la base de datos SQL Server remota a través de SQL Server Management Studio (SSMS) utilizando la cadena de conexión de producción de Monster SQL.
*   **Despliegue del Servidor WebSockets**: Conectar la cuenta de GitHub con Render y activar el despliegue automático del repositorio `/splitfly-server`.
