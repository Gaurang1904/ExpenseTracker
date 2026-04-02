import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { addExpense, deleteExpense, getExpenses } from '../services/api';
import { CATEGORY_CONFIG, theme } from '../theme';
import { Budget, Expense, User } from '../types';

const RUPEE = '\u20B9';
const WAVE = '\u{1F44B}';
const BELL = '\u{1F514}';
const DOT = '\u00B7';
const EMPTY = '\u{1F4ED}';
const SPARK = '\u2726';

function formatAmount(amount: number, currency = 'INR') {
  const symbol = currency === 'INR' ? RUPEE : '$';
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

function formatTimeAgo(dateString: string) {
  const diffMins = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const hours = Math.floor(diffMins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function localDateKey(input: string | Date) {
  const date = input instanceof Date ? input : new Date(input);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function isThisMonth(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
}

function ExpenseRow({
  item,
  onDelete,
  subtitle,
}: {
  item: Expense;
  onDelete: (id: number) => void;
  subtitle: string;
}) {
  const cfg = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG.Other;

  return (
    <View style={styles.txRow}>
      <View style={[styles.txIconWrap, { backgroundColor: cfg.glow, borderColor: cfg.color + '33' }]}>
        <Text style={styles.txIcon}>{cfg.emoji}</Text>
      </View>
      <View style={styles.txInfo}>
        <Text style={styles.txTitle}>
          {item.description}
          {item.merchant ? ` ${DOT} ${item.merchant}` : ''}
        </Text>
        <Text style={styles.txMeta}>{subtitle}</Text>
      </View>
      <View style={styles.txRight}>
        <Text style={[styles.txAmount, { color: cfg.color }]}>-{formatAmount(item.amount, item.currency)}</Text>
        <TouchableOpacity
          style={styles.deleteInlineBtn}
          onPress={() => onDelete(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.deleteInlineText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface Props {
  user: User;
  budget: Budget;
  showAddModal: boolean;
  onCloseAdd: () => void;
  showCalendarModal: boolean;
  onCloseCalendar: () => void;
}

export default function HomeScreen({
  user,
  budget,
  showAddModal,
  onCloseAdd,
  showCalendarModal,
  onCloseCalendar,
}: Props) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [inputText, setInputText] = useState('');
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showDayDetail, setShowDayDetail] = useState(false);

  const loadExpenses = useCallback(async () => {
    try {
      const data = await getExpenses(user.email);
      setExpenses(data);
    } catch {
      Alert.alert('Error', 'Could not load expenses.');
    } finally {
      setLoading(false);
    }
  }, [user.email]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const handleAdd = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      const expense = await addExpense(trimmed, user.email);
      setExpenses((prev) => [expense, ...prev]);
      setInputText('');
      onCloseAdd();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Could Not Add', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete', 'Remove this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(id, user.email);
            setExpenses((prev) => prev.filter((expense) => expense.id !== id));
          } catch {
            Alert.alert('Error', 'Could not delete.');
          }
        },
      },
    ]);
  };

  const currentMonthExpenses = expenses.filter((expense) => isThisMonth(expense.created_at));
  const totalSpent = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const budgetProgress = budget.amount > 0 ? Math.min(totalSpent / budget.amount, 1) : 0;
  const remaining = Math.max(budget.amount - totalSpent, 0);
  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const spendByDay = currentMonthExpenses.reduce<Record<string, number>>((acc, expense) => {
    const key = localDateKey(expense.created_at);
    acc[key] = (acc[key] ?? 0) + expense.amount;
    return acc;
  }, {});

  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const calendarDays = Array.from({ length: firstDay + daysInMonth }, (_, index) => {
    if (index < firstDay) return null;
    const day = index - firstDay + 1;
    return {
      day,
      key: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    };
  });

  const dayExpenses = selectedDateKey
    ? expenses.filter((expense) => localDateKey(expense.created_at) === selectedDateKey)
    : [];
  const dayTotal = dayExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const dayLabel = selectedDateKey
    ? new Date(`${selectedDateKey}T12:00:00`).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      })
    : '';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>Good {new Date().getHours() < 12 ? 'Morning' : 'Evening'}</Text>
            <Text style={styles.headerTitle}>{`${user.name} ${WAVE}`}</Text>
          </View>
          <View style={styles.circleBtn}>
            <Text style={styles.circleText}>{BELL}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{`Total Spent ${DOT} This Month`}</Text>
          <Text style={styles.cardAmount}>{formatAmount(totalSpent)}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${budgetProgress * 100}%` }]} />
          </View>
          <View style={styles.cardRow}>
            <Text style={styles.cardMeta}>Budget: {formatAmount(budget.amount)}</Text>
            <Text style={styles.cardMeta}>{formatAmount(remaining)} left</Text>
          </View>
        </View>

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          <Text style={styles.sectionCount}>{expenses.length} total</Text>
        </View>

        {loading ? (
          <Text style={styles.helperText}>Loading expenses...</Text>
        ) : expenses.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>{EMPTY}</Text>
            <Text style={styles.emptyTitle}>No transactions yet</Text>
          </View>
        ) : (
          expenses.map((item) => {
            return (
              <ExpenseRow
                key={item.id}
                item={item}
                subtitle={formatTimeAgo(item.created_at)}
                onDelete={handleDelete}
              />
            );
          })
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      <Modal visible={showCalendarModal} transparent animationType="fade" onRequestClose={onCloseCalendar}>
        <TouchableWithoutFeedback onPress={onCloseCalendar}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <View style={styles.sheetWrap}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{monthLabel}</Text>
            <Text style={styles.sheetSub}>Tap a day to view all expenses for that date</Text>
            <View style={styles.weekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <Text key={day} style={styles.weekText}>{day}</Text>
              ))}
            </View>
            <View style={styles.grid}>
              {calendarDays.map((item, index) =>
                item ? (
                  <TouchableOpacity
                    key={item.key}
                    style={[styles.dayCell, !!spendByDay[item.key] && styles.dayCellActive]}
                    onPress={() => {
                      setSelectedDateKey(item.key);
                      onCloseCalendar();
                      setTimeout(() => setShowDayDetail(true), 100);
                    }}
                  >
                    <Text style={styles.dayNumber}>{item.day}</Text>
                    {spendByDay[item.key] ? <Text style={styles.daySpend}>{formatAmount(spendByDay[item.key])}</Text> : null}
                  </TouchableOpacity>
                ) : (
                  <View key={`blank-${index}`} style={styles.dayCell} />
                )
              )}
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showDayDetail && !!selectedDateKey} transparent animationType="slide" onRequestClose={() => setShowDayDetail(false)}>
        <TouchableWithoutFeedback onPress={() => setShowDayDetail(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <View style={styles.sheetWrap}>
          <View style={[styles.sheet, styles.daySheet]}>
            <View style={styles.handle} />
            <View style={styles.dayHeader}>
              <View>
                <Text style={styles.sheetTitle}>{dayLabel}</Text>
                <Text style={styles.sheetSub}>{dayExpenses.length} expenses</Text>
              </View>
              <View style={styles.totalBadge}>
                <Text style={styles.totalBadgeText}>{formatAmount(dayTotal)}</Text>
              </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {dayExpenses.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyIcon}>{EMPTY}</Text>
                  <Text style={styles.emptyTitle}>No expenses on this day</Text>
                </View>
              ) : (
                dayExpenses.map((item) => {
                  return (
                    <ExpenseRow
                      key={item.id}
                      item={item}
                      subtitle={`${item.category} ${DOT} "${item.original_input}"`}
                      onDelete={handleDelete}
                    />
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showAddModal} transparent animationType="slide" onRequestClose={onCloseAdd}>
        <TouchableWithoutFeedback onPress={onCloseAdd}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetWrap}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>New Expense</Text>
            <Text style={styles.sheetSub}>{`Describe it naturally - AI does the rest ${SPARK}`}</Text>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder='e.g. "Lunch at Taj 850"'
              placeholderTextColor={theme.textMuted}
              editable={!adding}
            />
            <TouchableOpacity
              style={[styles.addBtn, (!inputText.trim() || adding) && styles.addBtnDisabled]}
              onPress={handleAdd}
              disabled={!inputText.trim() || adding}
            >
              {adding ? <ActivityIndicator color="#fff" /> : <Text style={styles.addBtnText}>{`Add Expense ${SPARK}`}</Text>}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 56 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerSub: { fontSize: 13, color: theme.textSecondary },
  headerTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary, marginTop: 2 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.card, borderWidth: 1, borderColor: theme.cardBorder, alignItems: 'center', justifyContent: 'center' },
  circleText: { fontSize: 18 },
  card: { backgroundColor: theme.card, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: theme.cardBorder, marginBottom: 22 },
  cardLabel: { fontSize: 12, color: theme.textSecondary, fontWeight: '600' },
  cardAmount: { fontSize: 36, fontWeight: '800', color: theme.textPrimary, marginTop: 6, marginBottom: 16 },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4, backgroundColor: theme.cyan },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  cardMeta: { fontSize: 12, color: theme.textSecondary, fontWeight: '600' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: theme.textPrimary },
  sectionCount: { fontSize: 13, color: theme.textSecondary },
  helperText: { color: theme.textSecondary },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: theme.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: theme.cardBorder, marginBottom: 10 },
  txIconWrap: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  txIcon: { fontSize: 24 },
  txInfo: { flex: 1 },
  txRight: { alignItems: 'flex-end', gap: 8 },
  txTitle: { fontSize: 15, fontWeight: '600', color: theme.textPrimary },
  txMeta: { fontSize: 12, color: theme.textMuted, marginTop: 4 },
  txAmount: { fontSize: 16, fontWeight: '700' },
  deleteInlineBtn: { backgroundColor: 'rgba(239,68,68,0.14)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.28)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  deleteInlineText: { color: theme.error, fontSize: 12, fontWeight: '800' },
  emptyBox: { alignItems: 'center', paddingVertical: 40 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.textPrimary },
  bottomSpace: { height: 100 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheetWrap: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  sheet: { backgroundColor: theme.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, borderTopWidth: 1, borderColor: theme.cardBorder },
  daySheet: { maxHeight: '82%' },
  handle: { width: 42, height: 4, borderRadius: 2, backgroundColor: theme.textMuted, alignSelf: 'center', marginBottom: 18 },
  sheetTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary },
  sheetSub: { fontSize: 13, color: theme.textSecondary, marginTop: 4, marginBottom: 16 },
  weekRow: { flexDirection: 'row', marginBottom: 10 },
  weekText: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: theme.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayCell: { width: '13%', minHeight: 54, borderRadius: 12, backgroundColor: '#0A0F24', alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  dayCellActive: { backgroundColor: theme.primaryLight },
  dayNumber: { fontSize: 14, fontWeight: '700', color: theme.textPrimary },
  daySpend: { fontSize: 8, fontWeight: '700', color: theme.primary, marginTop: 2 },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 },
  totalBadge: { backgroundColor: theme.primaryLight, borderRadius: 16, borderWidth: 1, borderColor: theme.cardBorder, paddingHorizontal: 14, paddingVertical: 10 },
  totalBadgeText: { color: theme.primary, fontWeight: '800', fontSize: 15 },
  input: { backgroundColor: '#0A0F24', borderRadius: 14, borderWidth: 1, borderColor: theme.primary, color: theme.textPrimary, paddingHorizontal: 16, paddingVertical: 14, marginBottom: 16 },
  addBtn: { backgroundColor: theme.primary, borderRadius: 14, paddingVertical: 16, alignItems: 'center' },
  addBtnDisabled: { opacity: 0.4 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
