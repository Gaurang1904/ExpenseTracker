import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { saveBudget } from '../services/storage';
import { Budget, User } from '../types';
import { theme } from '../theme';

const QUICK_AMOUNTS = [5000, 10000, 15000, 20000, 30000, 50000];

interface Props {
  user: User;
  onDone: (budget: Budget) => void;
}

export default function BudgetSetupScreen({ user, onDone }: Props) {
  const [type, setType] = useState<'monthly' | 'weekly'>('monthly');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    const num = parseFloat(amount);
    if (!num || num <= 0) { Alert.alert('Invalid Amount', 'Please enter a valid budget.'); return; }
    setLoading(true);
    const budget: Budget = { type, amount: num };
    await saveBudget(budget);
    setLoading(false);
    onDone(budget);
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          {/* Top */}
          <View style={styles.topArea}>
            <View style={styles.avatarRing}>
              <Text style={styles.avatarText}>{user.name[0].toUpperCase()}</Text>
            </View>
            <Text style={styles.greeting}>Hey, {user.name.split(' ')[0]}!</Text>
            <Text style={styles.subtitle}>Set your spending limit so we can{'\n'}keep you on track.</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>

            {/* Period toggle */}
            <Text style={styles.label}>BUDGET PERIOD</Text>
            <View style={styles.toggle}>
              {(['monthly', 'weekly'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.toggleOption, type === t && styles.toggleOptionActive]}
                  onPress={() => setType(t)}
                >
                  <Text style={[styles.toggleText, type === t && styles.toggleTextActive]}>
                    {t === 'monthly' ? '📅  Monthly' : '📆  Weekly'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Amount */}
            <Text style={styles.label}>BUDGET AMOUNT</Text>
            <View style={styles.amountRow}>
              <Text style={styles.rupeeSign}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
              />
            </View>

            {/* Quick chips */}
            <Text style={styles.label}>QUICK SELECT</Text>
            <View style={styles.chips}>
              {QUICK_AMOUNTS.map((a) => (
                <TouchableOpacity
                  key={a}
                  style={[styles.chip, amount === String(a) && styles.chipActive]}
                  onPress={() => setAmount(String(a))}
                >
                  <Text style={[styles.chipText, amount === String(a) && styles.chipTextActive]}>
                    ₹{a >= 1000 ? `${a / 1000}K` : a}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.btn, !amount && styles.btnDisabled]}
              onPress={handleSave}
              disabled={!amount || loading}
              activeOpacity={0.85}
            >
              <View style={[styles.btnInner, !amount && styles.btnInnerDisabled]}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.btnText}>Start Tracking 🚀</Text>
                }
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => onDone({ type: 'monthly', amount: 0 })} style={styles.skip}>
            <Text style={styles.skipText}>Skip for now</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  scroll: { padding: 24, paddingTop: 60, paddingBottom: 40 },

  topArea: { alignItems: 'center', marginBottom: 36 },
  avatarRing: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: theme.primaryLight,
    borderWidth: 1.5, borderColor: theme.primary,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 16,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 16,
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: theme.primary },
  greeting: { fontSize: 28, fontWeight: '800', color: theme.textPrimary },
  subtitle: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 22 },

  card: {
    backgroundColor: theme.card,
    borderRadius: 24, padding: 24,
    borderWidth: 1, borderColor: theme.cardBorder,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 24,
  },

  label: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 10, marginTop: 18 },

  toggle: {
    flexDirection: 'row',
    backgroundColor: '#0D1225',
    borderRadius: 12, padding: 4,
    borderWidth: 1, borderColor: theme.divider,
  },
  toggleOption: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  toggleOptionActive: {
    backgroundColor: theme.primaryLight,
    borderWidth: 1, borderColor: theme.primary,
  },
  toggleText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  toggleTextActive: { color: theme.primary, fontWeight: '700' },

  amountRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0D1225', borderRadius: 14,
    borderWidth: 1, borderColor: theme.primary,
    paddingHorizontal: 16,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 8,
  },
  rupeeSign: { fontSize: 26, fontWeight: '800', color: theme.cyan, marginRight: 8 },
  amountInput: { flex: 1, fontSize: 36, fontWeight: '800', color: theme.textPrimary, paddingVertical: 14 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#0D1225',
    borderWidth: 1, borderColor: theme.divider,
  },
  chipActive: { backgroundColor: theme.primaryLight, borderColor: theme.primary },
  chipText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  chipTextActive: { color: theme.primary },

  btn: { borderRadius: 14, marginTop: 24, overflow: 'hidden' },
  btnDisabled: { opacity: 0.4 },
  btnInner: { backgroundColor: theme.primary, paddingVertical: 16, alignItems: 'center', borderRadius: 14 },
  btnInnerDisabled: { backgroundColor: theme.textMuted },
  btnText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  skip: { alignItems: 'center', marginTop: 24 },
  skipText: { color: theme.textMuted, fontSize: 14 },
});
