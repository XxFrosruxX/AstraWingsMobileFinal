import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  ActivityIndicator,
  Modal, 
  TouchableWithoutFeedback 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';

import { RootStackParamList } from '../../../App';
import { authService } from '../../api/authService';
import { useLoading } from '../../context/LoadingContext';
import { useTheme, ThemeColors } from '../../context/ThemeContext';
import { useTranslation } from 'react-i18next';

export default function RegisterScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  
  const { showLoading, hideLoading } = useLoading();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { t, i18n } = useTranslation();

  const [isSubmitting, setIsSubmitting] = useState(false);

  const cycleLanguage = () => {
    const current = i18n.language || 'es';
    if (current.includes('es')) i18n.changeLanguage('en');
    else if (current.includes('en')) i18n.changeLanguage('ja');
    else i18n.changeLanguage('es');
  };

  const getLanguageLabel = () => {
    const lang = i18n.language || 'es';
    if (lang.includes('en')) return '🇺🇸 EN';
    if (lang.includes('ja')) return '🇯🇵 JA';
    return '🇪🇸 ES';
  };
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  
  const [documentType, setDocumentType] = useState('DNI');

  const [documentNumber, setDocumentNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    password: '',
    birthDate: ''
  });

  const [birthDate, setBirthDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showDocTypePicker, setShowDocTypePicker] = useState(false);

  const nameRegex = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/;
  const phoneRegex = /^[0-9]+$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const getAge = (dob: Date) => {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  };

  const validateField = (field: string, value: string) => {
    let errorMsg = '';
    switch (field) {
        case 'firstName':
        case 'lastName':
            if (value && !nameRegex.test(value)) errorMsg = t('register.errors.lettersOnly');
            break;
        case 'phone':
            if (value && !phoneRegex.test(value)) errorMsg = t('register.errors.numbersOnly');
            break;
        case 'email':
            if (value && !emailRegex.test(value)) errorMsg = t('register.errors.invalidEmail');
            break;
        case 'password':
            const lowerPass = value.toLowerCase();
            const lowerFirst = firstName.toLowerCase().trim();
            const lowerLast = lastName.toLowerCase().trim();
            
            if (value && value.length < 6) {
                errorMsg = t('register.errors.minChars');
            } else if (value && lowerFirst && lowerFirst.length >= 3 && lowerPass.includes(lowerFirst)) {
                errorMsg = t('register.errors.noName');
            } else if (value && lowerLast && lowerLast.length >= 3 && lowerPass.includes(lowerLast)) {
                errorMsg = t('register.errors.noLastName');
            } else if (value && !/(?=.*[A-Z])/.test(value)) {
                errorMsg = t('register.errors.needUpper');
            } else if (value && !/(?=.*\d)/.test(value)) {
                errorMsg = t('register.errors.needNumber');
            } else if (value && !/(?=.*[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/~`-])/.test(value)) {
                errorMsg = t('register.errors.needSpecial');
            }
            break;
    }
    setErrors(prev => ({ ...prev, [field]: errorMsg }));
  };

  const handleRegister = async () => {
    const age = getAge(birthDate);

    const validatePassword = (pass: string) => {
        const lowerPass = pass.toLowerCase();
        const lowerFirst = firstName.toLowerCase().trim();
        const lowerLast = lastName.toLowerCase().trim();
        if (!pass) return t('register.errors.required');
        if (pass.length < 6) return t('register.errors.minChars');
        if (lowerFirst && lowerFirst.length >= 3 && lowerPass.includes(lowerFirst)) return t('register.errors.noName');
        if (lowerLast && lowerLast.length >= 3 && lowerPass.includes(lowerLast)) return t('register.errors.noLastName');
        if (!/(?=.*[A-Z])/.test(pass)) return t('register.errors.needUpper');
        if (!/(?=.*\d)/.test(pass)) return t('register.errors.needNumber');
        if (!/(?=.*[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/~`-])/.test(pass)) return t('register.errors.needSpecial');
        return '';
    };

    const formErrors = {
        firstName: !firstName ? t('register.errors.required') : !nameRegex.test(firstName) ? t('register.errors.lettersOnly') : '',
        lastName: !lastName ? t('register.errors.required') : !nameRegex.test(lastName) ? t('register.errors.lettersOnly') : '',
        phone: !phone ? t('register.errors.required') : !phoneRegex.test(phone) ? t('register.errors.numbersOnly') : '',
        email: !email ? t('register.errors.required') : !emailRegex.test(email) ? t('register.errors.invalidEmail') : '',
        password: validatePassword(password),
        birthDate: age < 16 ? t('register.errors.minAge') : ''
    };

    setErrors(formErrors);

    if (Object.values(formErrors).some(err => err !== '')) {
        Alert.alert(t('register.alerts.invalidData'), t('register.alerts.checkFields'));
        return;
    }

    if (!documentNumber) {
        Alert.alert(t('register.alerts.missingData'), t('register.alerts.enterDoc'));
        return;
    }

    showLoading();
    setIsSubmitting(true);

    try {
      const registerData = {
        firstName,
        lastName,
        documentType, 
        documentNumber,
        phone,
        birthDate: birthDate.toISOString().split('T')[0],
        email,
        password
      };

      await authService.register(registerData);

      hideLoading();
      Alert.alert(
        t('register.alerts.welcome'), 
        t('register.alerts.accountCreated'), 
        [{ text: t('register.alerts.goToLogin'), onPress: () => navigation.navigate('Login') }]
      );

    } catch (error: any) {
      hideLoading();
      
      const status = error.response?.status;
      const message = error.response?.data?.message || '';
      
      if (status === 409 || message.toLowerCase().includes('registrado') || message.toLowerCase().includes('already exists')) {
          setErrors(prev => ({
              ...prev,
              email: t('register.errors.emailExists')
          }));
      } else {
          const mensaje = message || error.message || t('register.alerts.couldNotCreate');
          Alert.alert(t('register.alerts.regError'), mensaje);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') setShowDatePicker(false);
    if (selectedDate) {
        setBirthDate(selectedDate);
        if (getAge(selectedDate) >= 16) {
           setErrors(prev => ({ ...prev, birthDate: '' }));
        }
    }
  };

  const renderDatePicker = () => {
    if (!showDatePicker) return null;

    if (Platform.OS === 'android') {
      return (
        <DateTimePicker
          value={birthDate}
          mode="date"
          display="spinner"
          maximumDate={new Date()}
          onChange={onDateChange}
        />
      );
    }

    return (
      <Modal visible={showDatePicker} transparent animationType="slide">
         <TouchableWithoutFeedback onPress={() => setShowDatePicker(false)}>
           <View style={styles.modalOverlay}>
               <TouchableWithoutFeedback>
                 <View style={styles.modalContent}>
                     <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 15 }}>
                         <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                            <Text style={{ color: colors.textSecondary, fontSize: 16 }}>{t('register.cancel')}</Text>
                         </TouchableOpacity>
                         <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                            <Text style={{ color: colors.primary, fontSize: 16, fontWeight: 'bold' }}>{t('register.confirm')}</Text>
                         </TouchableOpacity>
                     </View>
                     <DateTimePicker
                        value={birthDate}
                        mode="date"
                        display="spinner"
                        maximumDate={new Date()}
                        onChange={onDateChange}
                        textColor={colors.text}
                     />
                 </View>
               </TouchableWithoutFeedback>
           </View>
         </TouchableWithoutFeedback>
      </Modal>
    );
  };

  const getInputStyle = (error: string) => [
      styles.glassInput, 
      error ? { borderColor: '#EF4444', borderWidth: 1 } : {}
  ];

  return (
    <ImageBackground
      source={require('../../../assets/images/Boeing 787-9 Dreamliner.png')}
      style={styles.background}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <StatusBar style="light" translucent={true} backgroundColor="transparent" />

      {/* Language Toggle Pill */}
      <TouchableOpacity 
        style={[styles.langPill, { top: insets.top + 10 }]} 
        onPress={cycleLanguage}
      >
        <Ionicons name="language" size={16} color="#FFF" style={{marginRight: 6}} />
        <Text style={styles.langPillText}>{getLanguageLabel()}</Text>
      </TouchableOpacity>
      
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView 
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20, paddingBottom: 40 }]}
          showsVerticalScrollIndicator={false}
        >
          
          <View style={styles.header}>
            <View style={styles.iconCircle}>
               <Ionicons name="person-add-outline" size={32} color="#FFF" />
            </View>
            <Text style={styles.title}>{t('register.title')}</Text>
            <Text style={styles.subtitle}>{t('register.subtitle')}</Text>
          </View>

          <View style={styles.formArea}>

            <View style={styles.row}>
              <View style={{ flex: 1, marginRight: 10 }}>
                  <View style={[getInputStyle(errors.firstName), { flexDirection: 'row', alignItems: 'center' }]}>
                     <Ionicons name="person-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                     <TextInput 
                        style={styles.input} 
                        placeholder={t('register.name')}
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        value={firstName} 
                        onChangeText={(t) => { setFirstName(t); validateField('firstName', t); }} 
                     />
                  </View>
                  {errors.firstName ? <Text style={styles.errorText}>{errors.firstName}</Text> : null}
              </View>

              <View style={{ flex: 1 }}>
                  <View style={[getInputStyle(errors.lastName), { flexDirection: 'row', alignItems: 'center' }]}>
                     <Ionicons name="person-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                     <TextInput 
                        style={styles.input} 
                        placeholder={t('register.lastName')} 
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        value={lastName} 
                        onChangeText={(t) => { setLastName(t); validateField('lastName', t); }} 
                     />
                  </View>
                  {errors.lastName ? <Text style={styles.errorText}>{errors.lastName}</Text> : null}
              </View>
            </View>

            <View style={styles.row}>
               <View style={{ flex: 1, marginRight: 10 }}>
                   <TouchableOpacity 
                      style={[styles.glassInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                      onPress={() => !isSubmitting && setShowDocTypePicker(true)}
                   >
                     <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                         <Ionicons name="card-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                         <Text style={{ color: '#FFF', fontSize: 14 }}>
                            {documentType === 'DNI' ? 'DNI' : documentType === 'CEDULA' ? 'CÉDULA' : 'PASAPORTE'}
                         </Text>
                     </View>
                     <Ionicons name="chevron-down" size={16} color="rgba(255,255,255,0.5)" />
                   </TouchableOpacity>
               </View>
              
               <View style={{ flex: 1 }}>
                  <View style={[styles.glassInput, { flexDirection: 'row', alignItems: 'center' }]}>
                     <Ionicons name="id-card-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                     <TextInput 
                        style={styles.input} 
                        placeholder={t('register.document')} 
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        keyboardType="numeric"
                        value={documentNumber} 
                        onChangeText={setDocumentNumber} 
                     />
                  </View>
               </View>
            </View>

            <View style={styles.row}>
               <View style={{ flex: 1, marginRight: 10 }}>
                   <View style={[getInputStyle(errors.phone), { flexDirection: 'row', alignItems: 'center' }]}>
                     <Ionicons name="call-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                     <TextInput 
                        style={styles.input} 
                        placeholder={t('register.phone')}
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        keyboardType="phone-pad"
                        value={phone} 
                        onChangeText={(t) => { setPhone(t); validateField('phone', t); }} 
                     />
                   </View>
                   {errors.phone ? <Text style={styles.errorText}>{errors.phone}</Text> : null}
               </View>

               <View style={{ flex: 1 }}>
                 <TouchableOpacity 
                    style={[getInputStyle(errors.birthDate), { flexDirection: 'row', alignItems: 'center' }]}
                    onPress={() => !isSubmitting && setShowDatePicker(true)}
                 >
                    <Ionicons name="calendar-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                    <Text style={{ color: '#FFF', fontSize: 14 }}>
                        {birthDate.toLocaleDateString()}
                    </Text>
                 </TouchableOpacity>
                 {errors.birthDate ? <Text style={styles.errorText}>{errors.birthDate}</Text> : null}
               </View>
             </View>
             
             {renderDatePicker()}

             {/* Document Type Picker Modal */}
             <Modal visible={showDocTypePicker} transparent animationType="fade">
                 <TouchableWithoutFeedback onPress={() => setShowDocTypePicker(false)}>
                     <View style={styles.modalOverlay}>
                         <TouchableWithoutFeedback>
                             <View style={styles.modalContent}>
                                 <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 15 }}>
                                     <Text style={{ color: colors.text, fontSize: 18, fontWeight: 'bold' }}>Tipo de Documento</Text>
                                     <TouchableOpacity onPress={() => setShowDocTypePicker(false)}>
                                        <Ionicons name="close" size={24} color={colors.textSecondary} />
                                     </TouchableOpacity>
                                 </View>
                                 
                                 {['DNI', 'CEDULA', 'PASSPORT'].map((type) => (
                                     <TouchableOpacity 
                                        key={type}
                                        style={[styles.modalItem, documentType === type && { backgroundColor: 'rgba(56, 189, 248, 0.1)', borderRadius: 10, paddingHorizontal: 10 }]}
                                        onPress={() => {
                                            setDocumentType(type);
                                            setShowDocTypePicker(false);
                                        }}
                                     >
                                         <Text style={[styles.modalItemText, documentType === type && { color: colors.primary, fontWeight: 'bold' }]}>
                                             {type === 'DNI' ? 'DNI' : type === 'CEDULA' ? 'Cédula' : 'Pasaporte'}
                                         </Text>
                                         {documentType === type && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
                                     </TouchableOpacity>
                                 ))}
                             </View>
                         </TouchableWithoutFeedback>
                     </View>
                 </TouchableWithoutFeedback>
             </Modal>

            <View style={{ marginBottom: 15 }}>
                <View style={[getInputStyle(errors.email), { flexDirection: 'row', alignItems: 'center' }]}>
                   <Ionicons name="mail-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                   <TextInput 
                      style={styles.input} 
                      placeholder={t('register.email')}
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      keyboardType="email-address" 
                      autoCapitalize="none"
                      value={email} 
                      onChangeText={(txt) => { setEmail(txt); validateField('email', txt); }} 
                   />
                </View>
                {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
            </View>

            <View style={{ marginBottom: 25 }}>
                <View style={[getInputStyle(errors.password), { flexDirection: 'row', alignItems: 'center' }]}>
                   <Ionicons name="lock-closed-outline" size={18} color="rgba(255,255,255,0.7)" style={{marginRight: 8}} />
                   <TextInput 
                      style={styles.input} 
                      placeholder={t('register.password')}
                      placeholderTextColor="rgba(255,255,255,0.5)"
                      secureTextEntry={!showPassword} 
                      value={password} 
                      onChangeText={(txt) => { setPassword(txt); validateField('password', txt); }} 
                   />
                   <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="rgba(255,255,255,0.7)" />
                   </TouchableOpacity>
                </View>
                {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
            </View>

            <TouchableOpacity 
              style={[styles.registerBtn, isSubmitting && { opacity: 0.7 }]} 
              onPress={handleRegister}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                  <ActivityIndicator color="#FFF" />
              ) : (
                  <>
                    <Text style={styles.registerBtnText}>{t('register.btnRegister')}</Text>
                    <Ionicons name="arrow-forward" size={20} color="#FFF" style={{ marginLeft: 8 }} />
                  </>
              )}
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.footer} 
              onPress={() => !isSubmitting && navigation.navigate('Login')}
            >
              <Text style={styles.footerText}>
                {t('register.alreadyHaveAccount')}
                <Text style={styles.loginLink}> {t('register.loginHere')}</Text>
              </Text>
            </TouchableOpacity>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>

    </ImageBackground>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  background: { flex: 1, width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10, 10, 10, 0.85)' },
  langPill: { position: 'absolute', right: 20, flexDirection: 'row', alignItems: 'center', backgroundColor: 'transparent', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', zIndex: 10 },
  langPillText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 25 },
  
  header: { alignItems: 'center', marginBottom: 30 },
  iconCircle: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: 'transparent',
    justifyContent: 'center', alignItems: 'center', marginBottom: 15,
    borderWidth: 1, borderColor: colors.primary
  },
  title: { fontSize: 26, fontWeight: '800', color: '#FFF', marginBottom: 5 },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },

  formArea: { width: '100%' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  
  glassInput: {
    backgroundColor: 'transparent',
    borderRadius: 16,
    height: 56,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 15,
    justifyContent: 'center'
  },
  
  input: { flex: 1, color: '#FFF', fontSize: 15, height: '100%' },
  errorText: { color: '#EF4444', fontSize: 11, fontWeight: '600', marginTop: 4, marginLeft: 4 },

  registerBtn: {
    backgroundColor: colors.primary, height: 56, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', marginTop: 10,
    flexDirection: 'row'
  },
  btnDisabled: { backgroundColor: '#64748B' },
  registerBtnText: { color: '#FFF', fontSize: 18, fontWeight: 'bold', letterSpacing: 0.5 },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 30, marginBottom: 20 },
  footerText: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },
  loginLink: { color: colors.primary, fontSize: 14, fontWeight: 'bold', textDecorationLine: 'underline' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 25 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 20, textAlign:'center' },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15, alignItems: 'center' },
  modalItemBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  modalItemText: { fontSize: 16, color: colors.text, fontWeight: '500' }
});