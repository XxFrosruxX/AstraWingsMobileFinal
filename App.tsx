import { NavigationContainer, DefaultTheme, DarkTheme, useNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { UIManager, Platform } from "react-native";
// LayoutAnimation support is natively enabled in the New Architecture

// INICIALIZAR I18N
import "./src/i18n";

// 1. IMPORTAMOS LAS PANTALLAS PÚBLICAS
import ExploreScreen from "./src/screens/Public/ExploreScreen";
import FleetScreen from "./src/screens/Public/FleetScreen";
import HomeScreen from "./src/screens/Public/HomeScreen";

// 2. IMPORTAMOS LAS PANTALLAS DE BOOKING
import BookingPassengersScreen from "./src/screens/Booking/BookingPassengersScreen";
import BookingSeatsScreen from "./src/screens/Booking/BookingSeatsScreen";
import BookingTypeScreen from "./src/screens/Booking/BookingTypeScreen";
import SelectReturnFlightScreen from "./src/screens/Booking/SelectReturnFlightScreen";
import BookingPaymentScreen from "./src/screens/Booking/BookingPaymentScreen";
import PaymentSuccessScreen from './src/screens/Booking/PaymentSuccessScreen';

// 3. IMPORTAMOS LAS PANTALLAS PRIVADAS
import MyTripsScreen from "./src/screens/Private/MyTripsScreen"; // 👈 IMPORTADO

// 3.5 IMPORTAMOS LAS PANTALLAS DE SPLIT & FLY
import SplitFlyLobbyScreen from "./src/screens/Booking/SplitFly/SplitFlyLobbyScreen";
import SplitFlyRoomScreen from "./src/screens/Booking/SplitFly/SplitFlyRoomScreen";
import SplitFlyPassengersScreen from "./src/screens/Booking/SplitFly/SplitFlyPassengersScreen";
import SplitPaymentScreen from "./src/screens/Booking/SplitFly/SplitPaymentScreen";
import AstraWingsXScreen from "./src/screens/Public/AstraWingsXScreen";

// 4. IMPORTAMOS LAS PANTALLAS DE AUTH Y ADMIN
import DashboardScreen from "./src/screens/Admin/DashboardScreen";
import ChangePasswordScreen from "./src/screens/Admin/Users/ChangePasswordScreen";
import UserFormScreen from "./src/screens/Admin/Users/UserFormScreen";
import UsersListScreen from "./src/screens/Admin/Users/UsersListScreen";
import LoginScreen from "./src/screens/Auth/LoginScreen";
import RegisterScreen from "./src/screens/Auth/RegisterScreen";

import { FlightDto } from "./src/types/flight.types";
import { UserStackParamList } from "./src/types/user.types";

// 5. IMPORTS DE CONTEXTOS
import LoadingScreen from "./src/components/LoadingScreen";
import { BookingProvider } from "./src/context/BookingContext";
import { LoadingProvider, useLoading } from "./src/context/LoadingContext";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";

// NOTIFICACIONES
import { requestNotificationPermissions } from "./src/utils/notifications";

// CHATBOT
import FloatingChatbot from "./src/components/Chatbot/FloatingChatbot";

// 6. DEFINIMOS LAS RUTAS Y SUS PARÁMETROS
export type RootStackParamList = {
  Home: undefined;
  Fleet: undefined;
  Explore: undefined;

  // === RUTAS DEL FLUJO DE RESERVA ===
  BookingType: { flight: FlightDto };
  SelectReturnFlight: { flights: FlightDto[]; outboundFlight: FlightDto };
  BookingSeats: undefined;
  BookingPassengers: undefined;

  // Pantalla de Pago
  BookingPayment: {
    reservationCode: string;
    reservationId: number;
    totalAmount?: number;
  };

  // Pantalla de Éxito
  PaymentSuccess: {
    reservationCode: string;
    transactionId: number;
  };

  // ✅ NUEVA RUTA: Mis Viajes
  MyTrips: undefined;

  // === RUTAS DE SPLIT & FLY / INNOVATION HUB ===
  AstraWingsX: undefined;
  SplitFlyLobby: undefined;
  SplitFlyRoom: { roomId: string };
  SplitFlyPassengers: { roomId: string };
  SplitPayment: { roomId: string };

  // Auth & Admin
  Login: undefined;
  Register: undefined;
  Dashboard: undefined;
} & UserStackParamList;

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppContent() {
  const { isLoading } = useLoading();
  const { isDark, colors } = useTheme();

  const navigationRef = useNavigationContainerRef();
  const [currentRouteName, setCurrentRouteName] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Solicitar permisos de notificación al abrir la app
    requestNotificationPermissions();
  }, []);

  const navigationTheme = isDark ? {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    }
  } : {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    }
  };

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />

      <NavigationContainer 
        theme={navigationTheme}
        ref={navigationRef}
        onReady={() => {
          setCurrentRouteName(navigationRef.getCurrentRoute()?.name);
        }}
        onStateChange={async () => {
          const currentRouteName = navigationRef.getCurrentRoute()?.name;
          setCurrentRouteName(currentRouteName);
        }}
      >
        <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      >
        {/* === ZONA PÚBLICA === */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Fleet" component={FleetScreen} />
        <Stack.Screen name="Explore" component={ExploreScreen} />

        {/* === ZONA DE BOOKING === */}
        <Stack.Screen name="BookingType" component={BookingTypeScreen} />
        <Stack.Screen
          name="SelectReturnFlight"
          component={SelectReturnFlightScreen}
          options={{ presentation: "modal", animation: "slide_from_bottom" }}
        />
        <Stack.Screen name="BookingSeats" component={BookingSeatsScreen} />
        <Stack.Screen name="BookingPassengers" component={BookingPassengersScreen} />
        <Stack.Screen name="BookingPayment" component={BookingPaymentScreen} />
        
        <Stack.Screen 
            name="PaymentSuccess" 
            component={PaymentSuccessScreen} 
            options={{ gestureEnabled: false }}
        />

        {/* ✅ PANTALLA DE MIS VIAJES REGISTRADA */}
        <Stack.Screen name="MyTrips" component={MyTripsScreen} />

        {/* === ZONA SPLIT & FLY & INNOVATION === */}
        <Stack.Screen name="AstraWingsX" component={AstraWingsXScreen} />
        <Stack.Screen name="SplitFlyLobby" component={SplitFlyLobbyScreen} />
        <Stack.Screen name="SplitFlyRoom" component={SplitFlyRoomScreen} />
        <Stack.Screen name="SplitFlyPassengers" component={SplitFlyPassengersScreen} />
        <Stack.Screen name="SplitPayment" component={SplitPaymentScreen} />

        {/* === ZONA DE AUTENTICACIÓN === */}
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />

        {/* === ZONA PRIVADA (ADMIN) === */}
        <Stack.Screen name="Dashboard" component={DashboardScreen} />
        <Stack.Screen name="UsersListScreen" component={UsersListScreen} />
        <Stack.Screen
          name="UserFormScreen"
          component={UserFormScreen}
          options={{
            headerShown: true, title: "", headerTransparent: true, headerTintColor: "#FFF",
          }}
        />
        <Stack.Screen
          name="ChangePasswordScreen"
          component={ChangePasswordScreen}
          options={{
            headerShown: true, title: "Seguridad", headerStyle: { backgroundColor: "#0F172A" }, headerTintColor: "#FFF",
          }}
        />
      </Stack.Navigator>
      </NavigationContainer>

      {/* PANTALLA DE CARGA GLOBAL */}
      {isLoading && <LoadingScreen />}

      {/* CHATBOT GLOBAL */}
      {currentRouteName !== 'Login' && currentRouteName !== 'Register' && (
        <FloatingChatbot />
      )}
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LoadingProvider>
        <BookingProvider>
          <AppContent />
        </BookingProvider>
      </LoadingProvider>
    </ThemeProvider>
  );
}