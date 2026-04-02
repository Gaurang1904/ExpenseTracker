import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { saveUser } from '../services/storage';
import { User } from '../types';
import { theme } from '../theme';

interface Props {
  onLogin: (user: User) => void;
}

export default function LoginScreen({ onLogin }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<'name' | 'email' | null>(null);

  const handleContinue = async () => {
    if (!name.trim()) { Alert.alert('Missing Name', 'Please enter your name.'); return; }
    if (!email.trim() || !email.includes('@')) { Alert.alert('Invalid Email', 'Please enter a valid email.'); return; }
    setLoading(true);
    const user: User = { name: name.trim(), email: email.trim().toLowerCase() };
    await saveUser(user);
    setLoading(false);
    onLogin(user);
  };

  const canSubmit = name.trim().length > 0 && email.includes('@');

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>

        {/* Logo */}
        <View style={styles.logoArea}>
          <View style={styles.logoRing}>
            <Text style={styles.logoEmoji}>💰</Text>
          </View>
          <Text style={styles.appName}>Expense AI</Text>
          <Text style={styles.tagline}>Track smarter. Spend wiser.</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Welcome</Text>
          <Text style={styles.cardSub}>Create your personal tracker</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>FULL NAME</Text>
            <View style={[styles.inputWrap, focused === 'name' && styles.inputWrapFocused]}>
              <Text style={styles.inputIcon}>👤</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Rahul Sharma"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="words"
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>EMAIL ADDRESS</Text>
            <View style={[styles.inputWrap, focused === 'email' && styles.inputWrapFocused]}>
              <Text style={styles.inputIcon}>✉️</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="rahul@gmail.com"
                placeholderTextColor={theme.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.btn, !canSubmit && styles.btnDisabled]}
            onPress={handleContinue}
            disabled={!canSubmit || loading}
            activeOpacity={0.8}
          >
            <View style={[styles.btnInner, !canSubmit && styles.btnInnerDisabled]}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.btnText}>Continue →</Text>
              }
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.privacy}>🔒 Your data stays on your device</Text>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  inner: { flex: 1, justifyContent: 'center', padding: 24 },

  logoArea: { alignItems: 'center', marginBottom: 40 },
  logoRing: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: theme.primaryLight,
    borderWidth: 1, borderColor: theme.cardBorder,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 20,
  },
  logoEmoji: { fontSize: 40 },
  appName: { fontSize: 30, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: theme.textSecondary, marginTop: 6 },

  card: {
    backgroundColor: theme.card,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1, borderColor: theme.cardBorder,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 24,
  },
  cardTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary, marginBottom: 4 },
  cardSub: { fontSize: 14, color: theme.textSecondary, marginBottom: 28 },

  inputGroup: { marginBottom: 18 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 8 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0D1225', borderRadius: 14,
    borderWidth: 1, borderColor: theme.divider,
    paddingHorizontal: 14, gap: 10,
  },
  inputWrapFocused: { borderColor: theme.primary, shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 8 },
  inputIcon: { fontSize: 16 },
  input: { flex: 1, fontSize: 15, color: theme.textPrimary, paddingVertical: 14 },

  btn: { borderRadius: 14, marginTop: 8, overflow: 'hidden' },
  btnDisabled: { opacity: 0.4 },
  btnInner: { backgroundColor: theme.primary, paddingVertical: 16, alignItems: 'center', borderRadius: 14 },
  btnInnerDisabled: { backgroundColor: theme.textMuted },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  privacy: { color: theme.textMuted, fontSize: 13, textAlign: 'center', marginTop: 28 },
});
