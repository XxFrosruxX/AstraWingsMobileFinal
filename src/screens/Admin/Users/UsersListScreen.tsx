import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../App';
import { User } from '../../../types/user.types';
import { userService } from '../../../api/userService';
import { useTheme, ThemeColors } from '../../../context/ThemeContext';

export default function UsersListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');

  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (searchText === '') {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(user => 
        user.id.toString().includes(searchText) || 
        user.email.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  }, [searchText, users]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (error) {
      console.error(error);
      // No mostramos alerta aquí para no bloquear la UI si falla en silencio
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (user: User) => {
    Alert.alert(
      'Eliminar Usuario',
      `¿Estás seguro de eliminar a ${user.firstName}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await userService.deleteUser(user.id);
              fetchUsers(); 
            } catch (error) {
              Alert.alert('Error', 'No se pudo eliminar.');
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderUserCard = ({ item }: { item: User }) => {
    const isCustomer = item.role === 'Customer';
    const isActive = item.status === 'Active';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.userInfoContainer}>
            <View style={[styles.avatar, isCustomer ? styles.avatarCustomer : styles.avatarAdmin]}>
              <Text style={styles.avatarText}>
                {item.firstName ? item.firstName.charAt(0) : 'U'}
              </Text>
            </View>
            <View>
              <Text style={styles.userName}>{item.firstName} {item.lastName}</Text>
              <Text style={styles.userId}>ID: #{item.id}</Text>
            </View>
          </View>
          <View style={[styles.roleBadge, isCustomer ? styles.roleBadgeCustomer : styles.roleBadgeAdmin]}>
            <Text style={styles.roleText}>{item.role ? item.role.toUpperCase() : 'USER'}</Text>
          </View>
        </View>

        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}> {item.email}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="call-outline" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}> {item.phoneNumber || 'N/A'}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.statusContainer}>
            <View style={[styles.statusDot, isActive ? styles.statusActive : styles.statusInactive]} />
            <Text style={styles.statusText}>{item.status || 'Unknown'}</Text>
          </View>

          <View style={styles.actionsContainer}>
            <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => navigation.navigate('UserFormScreen', { userId: item.id })}
            >
              <Ionicons name="pencil-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            
            <TouchableOpacity 
                style={styles.actionButton}
                onPress={() => navigation.navigate('ChangePasswordScreen', { userId: item.id, email: item.email })}
            >
              <Ionicons name="key-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={() => handleDelete(item)}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Usuarios & Accesos</Text>
        <View style={{ width: 24 }} /> 
      </View>
      
      <Text style={styles.headerSubtitle}>Gestiona perfiles, roles y seguridad.</Text>

      <View style={styles.actionsHeader}>
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar..."
            placeholderTextColor={colors.textSecondary}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>
        <TouchableOpacity 
            style={styles.addButton}
            onPress={() => navigation.navigate('UserFormScreen', { userId: undefined })}
        >
          <Ionicons name="add" size={20} color="#FFF" />
          <Text style={styles.addButtonText}>Nuevo</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={filteredUsers}
          renderItem={renderUserCard}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10 },
  backButton: { padding: 5 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: colors.text },
  headerSubtitle: { fontSize: 14, color: colors.textSecondary, paddingHorizontal: 20, marginBottom: 20 },
  actionsHeader: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 20, gap: 10 },
  searchContainer: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 10, borderWidth: 1, borderColor: colors.border },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, height: 45, color: colors.text },
  addButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, paddingHorizontal: 15, borderRadius: 10, height: 45 },
  addButtonText: { color: '#FFF', fontWeight: 'bold', marginLeft: 5 },
  listContent: { paddingHorizontal: 20, paddingBottom: 30 },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20, marginBottom: 15, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 },
  userInfoContainer: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarAdmin: { backgroundColor: colors.primary },
  avatarCustomer: { backgroundColor: '#0EA5E9' },
  avatarText: { color: '#FFF', fontWeight: 'bold', fontSize: 18 },
  userName: { color: colors.text, fontSize: 18, fontWeight: 'bold' },
  userId: { color: colors.textSecondary, fontSize: 12 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  roleBadgeAdmin: { backgroundColor: isDark ? 'rgba(79, 70, 229, 0.2)' : colors.primaryLight },
  roleBadgeCustomer: { backgroundColor: isDark ? 'rgba(14, 165, 233, 0.2)' : '#E0F2FE' },
  roleText: { color: colors.text, fontSize: 10, fontWeight: 'bold' },
  detailsContainer: { marginBottom: 15 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  detailText: { color: colors.textSecondary, fontSize: 14, marginLeft: 10 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 15 },
  statusContainer: { flexDirection: 'row', alignItems: 'center' },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  statusActive: { backgroundColor: '#10B981' },
  statusInactive: { backgroundColor: '#EF4444' },
  statusText: { color: colors.text, fontSize: 12, fontWeight: 'bold' },
  actionsContainer: { flexDirection: 'row', gap: 15 },
  actionButton: { padding: 5 },
});