import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  FlatList, 
  Alert, 
  Dimensions 
} from 'react-native';
import ScreenWrapper from '../../components/ScreenWrapper';
import { Ionicons } from '@expo/vector-icons';
import { authService } from '../../api/authService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme, ThemeColors } from '../../context/ThemeContext';

const MENU_ITEMS = [
  { id: '1', title: 'Dashboard', icon: 'grid-outline' },
  { id: '2', title: 'Usuarios', icon: 'people-outline' },
  { id: '3', title: 'Vuelos', icon: 'airplane-outline' },
  { id: '4', title: 'Aeropuertos', icon: 'business-outline' },
  { id: '5', title: 'Aeronaves', icon: 'paper-plane-outline' },
  { id: '6', title: 'Promociones', icon: 'megaphone-outline' },
  { id: '7', title: 'Reservas', icon: 'ticket-outline' },
  { id: '8', title: 'Pasajeros', icon: 'person-add-outline' },
];

const { width } = Dimensions.get('window');

interface DashboardProps {
  navigation: any;
}

export default function DashboardScreen({ navigation }: DashboardProps) {
  const [adminName, setAdminName] = useState('Admin');

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const userJson = await AsyncStorage.getItem('user');
      if (userJson) {
        const user = JSON.parse(userJson);
        setAdminName(user.fullName || 'Administrador');
      }
    } catch (e) {
      console.log('Error cargando usuario', e);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      "Cerrar Sesión",
      "¿Estás seguro que deseas salir?",
      [
        { text: "Cancelar", style: "cancel" },
        { 
          text: "Salir", 
          style: "destructive",
          onPress: async () => {
            await authService.logout();
            navigation.reset({
              index: 0,
              routes: [{ name: 'Home' }], 
            });
          }
        }
      ]
    );
  };

  const handlePressItem = (itemTitle: string) => {
    if (itemTitle === 'Usuarios') {
      navigation.navigate('UsersListScreen');
    } else if (itemTitle === 'Reservas') {
      navigation.navigate('ReservationsScreen');
    } else {
      Alert.alert('Próximamente', `Módulo de ${itemTitle} en construcción`);
    }
  };

  const renderItem = ({ item }: any) => (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.7}
      onPress={() => handlePressItem(item.title)}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={item.icon as any} size={32} color={colors.primary} />
      </View>
      <Text style={styles.cardText}>{item.title}</Text>
    </TouchableOpacity>
  );

  return (
    <ScreenWrapper backgroundColor={colors.background} statusBarColor={isDark ? "light-content" : "dark-content"}>
      
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>AstraWings Admin</Text>
            <Text style={styles.headerSubtitle}>Hola, {adminName}</Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
              <Ionicons name="person-circle" size={40} color={colors.text} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={MENU_ITEMS}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.gridContainer}
          columnWrapperStyle={styles.row}
          showsVerticalScrollIndicator={false}
        />

        <View style={styles.footer}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={24} color="#EF4444" />
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </View>
      </View>
      
    </ScreenWrapper>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background, 
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  profileButton: {
  },
  gridContainer: {
    paddingHorizontal: 15,
    paddingBottom: 100, 
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  card: {
    backgroundColor: colors.card,
    width: (width - 45) / 2,
    paddingVertical: 25,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconContainer: {
    backgroundColor: colors.primaryLight,
    padding: 12,
    borderRadius: 50,
    marginBottom: 12,
  },
  cardText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#FEF2F2',
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  logoutText: {
    color: '#EF4444',
    fontWeight: 'bold',
    fontSize: 16,
    marginLeft: 10,
  },
});