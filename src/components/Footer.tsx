import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme, ThemeColors } from '../context/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';

export default function Footer() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const styles = getStyles(colors, isDark);
  const navigation = useNavigation<any>();

  return (
    <View style={styles.footerContainer}>
      {/* CTA Section (GPT Taste Action) */}
      <View style={{ marginBottom: 40, alignItems: 'center' }}>
          <Text style={{ fontSize: 48, fontWeight: '900', color: colors.text, textAlign: 'center', lineHeight: 52 }}>
            AstraWings
          </Text>
          <TouchableOpacity style={{ marginTop: 20, backgroundColor: colors.text, paddingVertical: 16, paddingHorizontal: 40, borderRadius: 30 }}>
             <Text style={{ color: colors.background, fontSize: 16, fontWeight: '800' }}>{t('footer.bookNow') || 'Book Now'}</Text>
          </TouchableOpacity>
      </View>

      {/* Modern Grid Links sin etiquetas baratas */}
      <View style={styles.footerLinksGrid}>
         <View style={styles.linkColumn}>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}><Text style={styles.linkItem}>{t('footer.aboutUs')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Fleet')}><Text style={styles.linkItem}>{t('footer.fleet')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Explore')}><Text style={styles.linkItem}>{t('footer.sustainability')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}><Text style={styles.linkItem}>{t('footer.careers')}</Text></TouchableOpacity>
         </View>
         <View style={styles.linkColumn}>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}><Text style={styles.linkItem}>{t('footer.helpCenter')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('MyTrips')}><Text style={styles.linkItem}>{t('footer.flightStatus')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Home')}><Text style={styles.linkItem}>{t('footer.contactUs')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('MyTrips')}><Text style={styles.linkItem}>{t('footer.claims')}</Text></TouchableOpacity>
         </View>
      </View>

      <View style={styles.divider} />
      
      {/* Social & Copy Row */}
      <View style={styles.bottomRow}>
         <Text style={styles.copy}>{t('footer.copyright')}</Text>
         <View style={styles.socialRow}>
             <TouchableOpacity style={styles.socialBtn}><Ionicons name="logo-instagram" size={20} color={colors.textSecondary} /></TouchableOpacity>
             <TouchableOpacity style={styles.socialBtn}><Ionicons name="logo-twitter" size={20} color={colors.textSecondary} /></TouchableOpacity>
             <TouchableOpacity style={styles.socialBtn}><Ionicons name="logo-facebook" size={20} color={colors.textSecondary} /></TouchableOpacity>
         </View>
      </View>
      
      <View style={{height: 40}} />
    </View>
  );
}

const getStyles = (colors: ThemeColors, isDark: boolean) => StyleSheet.create({
  footerContainer: { 
    padding: 24, 
    paddingTop: 60, 
    paddingBottom: 80,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  footerLinksGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10, flexWrap: 'wrap' },
  linkColumn: { width: '45%', marginBottom: 20 },
  linkItem: { fontSize: 16, marginBottom: 24, color: colors.textSecondary, fontWeight: '500' },
  
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 30 },
  
  bottomRow: { flexDirection: 'column', alignItems: 'center', gap: 24 },
  socialRow: { flexDirection: 'row', gap: 16 },
  socialBtn: { 
    width: 48, 
    height: 48, 
    borderRadius: 24, 
    backgroundColor: colors.background, 
    justifyContent: 'center', 
    alignItems: 'center', 
    borderWidth: 1, 
    borderColor: colors.border 
  },
  copy: { textAlign: 'center', color: colors.textSecondary, fontSize: 12, lineHeight: 20 },
});