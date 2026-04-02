import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../theme';
import { Budget, User } from '../types';
import { saveBudget } from '../services/storage';

const QUICK_AMOUNTS = [5000, 10000, 15000, 20000, 30000, 50000];

interface Props {
  user: User;
  budget: Budget;
  onLogout: () => void;
  onBudgetUpdate: (b: Budget) => void;
}

export default function ProfileScreen({ user, budget, onLogout, onBudgetUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState<'monthly' | 'weekly'>(budget.type);
  const [amount, setAmount] = useState(String(budget.amount));

  const handleSave = async () => {
    const num = parseFloat(amount);
    if (!num || num <= 0) { Alert.alert('Invalid', 'Enter a valid budget.'); return; }
    const b: Budget = { type, amount: num };
    await saveBudget(b);
    onBudgetUpdate(b);
    setEditing(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <Text style={styles.headerTitle}>Profile</Text>

        {/* Avatar card */}
        <View style={styles.avatarCard}>
          <View style={styles.avatarRing}>
            <Text style={styles.avatarLetter}>{user.name[0].toUpperCase()}</Text>
          </View>
          <Text style={styles.userName}>{user.name}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
        </View>

        {/* Budget section */}
        <Text style={styles.sectionLabel}>BUDGET SETTINGS</Text>
        <View style={styles.card}>
          <View style={styles.budgetRow}>
            <Text style={styles.budgetLabel}>Current Budget</Text>
            <Text style={styles.budgetValue}>₹{budget.amount.toLocaleString('en-IN')}</Text>
          </View>
          <View style={styles.budgetRow}>
            <Text style={styles.budgetLabel}>Period</Text>
            <Text style={styles.budgetValue}>{budget.type === 'monthly' ? '📅 Monthly' : '📆 Weekly'}</Text>
          </View>

          {editing ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.editLabel}>PERIOD</Text>
              <View style={styles.toggle}>
                {(['monthly', 'weekly'] as const).map(t => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.toggleOption, type === t && styles.toggleOptionActive]}
                    onPress={() => setType(t)}
                  >
                    <Text style={[styles.toggleText, type === t && styles.toggleTextActive]}>
                      {t === 'monthly' ? 'Monthly' : 'Weekly'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.editLabel}>QUICK SELECT</Text>
              <View style={styles.chips}>
                {QUICK_AMOUNTS.map(a => (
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

              <View style={styles.editBtns}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => setEditing(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                  <Text style={styles.saveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)}>
              <Text style={styles.editBtnText}>Edit Budget</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* App info */}
        <Text style={styles.sectionLabel}>APP</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>AI Model</Text>
            <Text style={styles.infoValue}>LLaMA 3.3 (Groq)</Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={() => {
          Alert.alert('Log Out', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: onLogout },
          ]);
        }}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 56 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: theme.textPrimary, marginBottom: 24 },

  avatarCard: {
    backgroundColor: theme.card, borderRadius: 24, padding: 24, alignItems: 'center',
    borderWidth: 1, borderColor: theme.cardBorder, marginBottom: 28,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 16,
  },
  avatarRing: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: theme.primaryLight,
    borderWidth: 2, borderColor: theme.primary,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 16,
  },
  avatarLetter: { fontSize: 34, fontWeight: '800', color: theme.primary },
  userName: { fontSize: 20, fontWeight: '800', color: theme.textPrimary },
  userEmail: { fontSize: 14, color: theme.textSecondary, marginTop: 4 },

  sectionLabel: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1.2, marginBottom: 10 },

  card: {
    backgroundColor: theme.card, borderRadius: 20, padding: 18, marginBottom: 24,
    borderWidth: 1, borderColor: theme.cardBorder,
  },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.divider },
  budgetLabel: { fontSize: 14, color: theme.textSecondary },
  budgetValue: { fontSize: 14, fontWeight: '700', color: theme.textPrimary },

  divider: { height: 1, backgroundColor: theme.divider, marginVertical: 14 },
  editLabel: { fontSize: 11, fontWeight: '700', color: theme.textMuted, letterSpacing: 1, marginBottom: 8, marginTop: 8 },

  toggle: { flexDirection: 'row', backgroundColor: '#0A0F24', borderRadius: 10, padding: 3, borderWidth: 1, borderColor: theme.divider, marginBottom: 14 },
  toggleOption: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  toggleOptionActive: { backgroundColor: theme.primaryLight, borderWidth: 1, borderColor: theme.primary },
  toggleText: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  toggleTextActive: { color: theme.primary, fontWeight: '700' },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: '#0A0F24', borderWidth: 1, borderColor: theme.divider },
  chipActive: { backgroundColor: theme.primaryLight, borderColor: theme.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  chipTextActive: { color: theme.primary },

  editBtns: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: theme.cardBorder },
  cancelText: { color: theme.textSecondary, fontWeight: '600' },
  saveBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: theme.primary },
  saveText: { color: '#fff', fontWeight: '700' },

  editBtn: { marginTop: 14, paddingVertical: 12, alignItems: 'center', borderRadius: 12, borderWidth: 1, borderColor: theme.primary },
  editBtnText: { color: theme.primary, fontWeight: '700' },

  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.divider },
  infoLabel: { fontSize: 14, color: theme.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '600', color: theme.textPrimary },

  logoutBtn: { paddingVertical: 16, alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', backgroundColor: 'rgba(239,68,68,0.08)' },
  logoutText: { color: theme.error, fontWeight: '700', fontSize: 15 },
});
