import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { Expense, User, Budget } from '../types';
import { addExpense, deleteExpense, getExpenses } from '../services/api';

const CATEGORY_CONFIG: Record<string, { emoji: string; color: string; light: string }> = {
  'Food & Dining':     { emoji: '🍔', color: '#FF6B6B', light: '#FFF0F0' },
  Transport:           { emoji: '🚗', color: '#4ECDC4', light: '#F0FAFA' },
  Shopping:            { emoji: '🛒', color: '#FFB347', light: '#FFF8F0' },
  Entertainment:       { emoji: '📺', color: '#A29BFE', light: '#F5F3FF' },
  'Bills & Utilities': { emoji: '📄', color: '#74B9FF', light: '#F0F7FF' },
  Health:              { emoji: '💊', color: '#55EFC4', light: '#F0FFF9' },
  Travel:              { emoji: '✈️', color: '#FD79A8', light: '#FFF0F6' },
  Other:               { emoji: '📦', color: '#B2BEC3', light: '#F5F6FA' },
};

function getGreeting(name: string): string {
  const h = new Date().getHours();
  const first = name.split(' ')[0];
  if (h < 12) return `Good morning, ${first}! ☀️`;
  if (h < 17) return `Good afternoon, ${first}! 👋`;
  return `Good evening, ${first}! 🌙`;
}

function formatAmount(amount: number, currency = 'INR'): string {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

function formatTimeAgo(dateString: string): string {
  const diffMins = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffH = Math.floor(diffMins / 60);
  if (diffH < 24) return `${diffH}h ago`;
  if (Math.floor(diffH / 24) === 1) return 'Yesterday';
  return `${Math.floor(diffH / 24)}d ago`;
}

function isThisWeek(dateString: string): boolean {
  const d = new Date(dateString);
  const now = new Date();
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay()); weekStart.setHours(0,0,0,0);
  return d >= weekStart;
}

function isToday(dateString: string): boolean {
  const d = new Date(dateString);
  const now = new Date();
  return d.getDate() === now.getDate() && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function isThisMonth(dateString: string): boolean {
  const d = new Date(dateString);
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

function getLocalDateKey(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

// Skeleton loader item
function SkeletonCard() {
  const anim = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 0.7, duration: 700, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={[styles.skeletonCard, { opacity: anim }]}>
      <View style={styles.skeletonCircle} />
      <View style={styles.skeletonLines}>
        <View style={styles.skeletonLineShort} />
        <View style={styles.skeletonLineLong} />
      </View>
    </Animated.View>
  );
}

// Swipeable expense card
function SwipeableCard({ item, onDelete }: { item: Expense; onDelete: () => void }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const SWIPE_THRESHOLD = -75;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8,
      onPanResponderMove: (_, { dx }) => {
        if (dx < 0) translateX.setValue(Math.max(dx, -90));
      },
      onPanResponderRelease: (_, { dx }) => {
        if (dx < SWIPE_THRESHOLD) {
          Animated.spring(translateX, { toValue: -80, useNativeDriver: true }).start();
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    })
  ).current;

  const { emoji, color, light } = CATEGORY_CONFIG[item.category] ?? CATEGORY_CONFIG['Other'];

  return (
    <View style={styles.swipeWrapper}>
      {/* Delete background */}
      <View style={styles.deleteBackground}>
        <Text style={styles.deleteText}>🗑️{'\n'}Delete</Text>
      </View>
      {/* Card */}
      <Animated.View
        style={[styles.expenseCard, { backgroundColor: light, transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start()}
        >
          <View style={styles.cardInner}>
            <View style={[styles.categoryBar, { backgroundColor: color }]} />
            <View style={[styles.emojiCircle, { backgroundColor: color + '22' }]}>
              <Text style={styles.emojiText}>{emoji}</Text>
            </View>
            <View style={styles.expenseInfo}>
              <Text style={[styles.categoryLabel, { color }]}>{item.category}</Text>
              <Text style={styles.descText} numberOfLines={1}>
                {item.description}{item.merchant ? ` · ${item.merchant}` : ''}
              </Text>
              <Text style={styles.originalText} numberOfLines={1}>"{item.original_input}"</Text>
              <Text style={styles.timeText}>{formatTimeAgo(item.created_at)}</Text>
            </View>
            <View style={styles.expenseRight}>
              <Text style={[styles.amountText, { color }]}>
                {formatAmount(item.amount, item.currency)}
              </Text>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => { Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start(); onDelete(); }}
              >
                <Text style={styles.deleteBtnText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

interface Props {
  user: User;
  budget: Budget;
  onLogout: () => void;
}

export default function ExpenseTrackerScreen({ user, budget, onLogout }: Props) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [successExpense, setSuccessExpense] = useState<Expense | null>(null);
  const [showInput, setShowInput] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'today' | 'week'>('week');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const successAnim = useRef(new Animated.Value(0)).current;
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadExpenses = useCallback(async () => {
    try {
      const data = await getExpenses(user.email);
      setExpenses(data);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load.');
    } finally {
      setInitialLoading(false);
    }
  }, [user.email]);

  useEffect(() => { loadExpenses(); }, [loadExpenses]);

  const showSuccess = (expense: Expense) => {
    setSuccessExpense(expense);
    successAnim.setValue(0);
    Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 8 }).start();
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => {
      Animated.timing(successAnim, { toValue: 0, duration: 300, useNativeDriver: true })
        .start(() => setSuccessExpense(null));
    }, 3000);
  };

  const handleAdd = async () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const expense = await addExpense(trimmed, user.email);
      setInputText('');
      setShowInput(false);
      setExpenses((prev) => [expense, ...prev]);
      showSuccess(expense);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Could Not Add', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Expense', 'Remove this expense?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteExpense(id, user.email);
            setExpenses((prev) => prev.filter((e) => e.id !== id));
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          } catch (err) {
            Alert.alert('Error', err instanceof Error ? err.message : 'Failed to delete.');
          }
        },
      },
    ]);
  };

  // Unified filter — selectedDateKey overrides timeFilter
  const filteredByTime = expenses.filter((e) => {
    if (selectedDateKey) return getLocalDateKey(e.created_at) === selectedDateKey;
    return timeFilter === 'today' ? isToday(e.created_at) : isThisWeek(e.created_at);
  });
  const displayed = activeCategory
    ? filteredByTime.filter((e) => e.category === activeCategory)
    : filteredByTime;

  // Budget calc
  const budgetExpenses = expenses.filter((e) =>
    budget.type === 'monthly' ? isThisMonth(e.created_at) : isThisWeek(e.created_at)
  );
  const totalSpent = budgetExpenses.reduce((s, e) => s + e.amount, 0);
  const budgetProgress = budget.amount > 0 ? Math.min(totalSpent / budget.amount, 1) : 0;
  const budgetColor = budgetProgress > 0.9 ? '#FF6B6B' : budgetProgress > 0.7 ? '#FFB347' : '#55EFC4';

  // Category totals for breakdown bar + spending cards
  const categoryTotals = Object.keys(CATEGORY_CONFIG).map((cat) => ({
    cat,
    total: budgetExpenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
    ...CATEGORY_CONFIG[cat],
  })).filter((c) => c.total > 0);

  const activeCategories = [...new Set(filteredByTime.map((e) => e.category))];
  const currentMonth = new Date();
  const monthLabel = currentMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const leadingBlanks = firstDayOfMonth.getDay();
  const calendarDays = Array.from({ length: leadingBlanks + daysInMonth }, (_, index) => {
    if (index < leadingBlanks) return null;
    const dayNumber = index - leadingBlanks + 1;
    const dateKey = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`;
    return { dayNumber, dateKey };
  });
  const currentMonthExpenses = expenses.filter((e) => isThisMonth(e.created_at));
  const calendarSpendByDay = currentMonthExpenses.reduce<Record<string, number>>((acc, expense) => {
    const key = getLocalDateKey(expense.created_at);
    acc[key] = (acc[key] ?? 0) + expense.amount;
    return acc;
  }, {});

  const openProfileMenu = () => {
    Alert.alert(user.name, user.email, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#667eea', '#764ba2']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>{getGreeting(user.name)}</Text>
            <Text style={styles.headerSub}>{budget.type === 'monthly' ? 'Monthly' : 'Weekly'} budget tracker</Text>
          </View>
          <TouchableOpacity style={styles.avatarBtn} onPress={openProfileMenu}>
            <Text style={styles.avatarText}>{user.name[0].toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        {/* Unified filter toggle */}
        <View style={styles.unifiedToggle}>
          <TouchableOpacity
            style={[styles.unifiedOption, !selectedDateKey && timeFilter === 'today' && styles.unifiedOptionActive]}
            onPress={() => { setTimeFilter('today'); setSelectedDateKey(null); setActiveCategory(null); }}
          >
            <Text style={[styles.unifiedOptionText, !selectedDateKey && timeFilter === 'today' && styles.unifiedOptionTextActive]}>
              Today
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.unifiedOption, !selectedDateKey && timeFilter === 'week' && styles.unifiedOptionActive]}
            onPress={() => { setTimeFilter('week'); setSelectedDateKey(null); setActiveCategory(null); }}
          >
            <Text style={[styles.unifiedOptionText, !selectedDateKey && timeFilter === 'week' && styles.unifiedOptionTextActive]}>
              This Week
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.unifiedOption, !!selectedDateKey && styles.unifiedOptionActive]}
            onPress={() => setShowCalendarPicker(true)}
          >
            <Text style={[styles.unifiedOptionText, !!selectedDateKey && styles.unifiedOptionTextActive]}>
              {selectedDateKey ? formatDateLabel(selectedDateKey) : '📅 Date'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Total */}
        <Text style={styles.totalAmount}>
          {formatAmount(filteredByTime.reduce((s, e) => s + e.amount, 0))}
        </Text>
        <Text style={styles.totalSub}>{filteredByTime.length} expense{filteredByTime.length !== 1 ? 's' : ''}</Text>

        {/* Budget progress */}
        {budget.amount > 0 && (
          <View style={styles.budgetSection}>
            <View style={styles.budgetRow}>
              <Text style={styles.budgetLabel}>
                {budget.type === 'monthly' ? 'Monthly' : 'Weekly'} Budget
              </Text>
              <Text style={styles.budgetLabel}>
                {formatAmount(totalSpent)} / {formatAmount(budget.amount)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: `${budgetProgress * 100}%`, backgroundColor: budgetColor }]} />
            </View>
            <Text style={[styles.budgetPct, { color: budgetColor }]}>
              {Math.round(budgetProgress * 100)}% used · {formatAmount(Math.max(budget.amount - totalSpent, 0))} left
            </Text>
          </View>
        )}

        {/* Category breakdown bar */}
        {categoryTotals.length > 0 && totalSpent > 0 && (
          <View style={styles.breakdownBar}>
            {categoryTotals.map(({ cat, total, color }) => (
              <View key={cat} style={[styles.breakdownSegment, { flex: total / totalSpent, backgroundColor: color }]} />
            ))}
          </View>
        )}
      </LinearGradient>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

        {/* Success card */}
        {successExpense && (
          <Animated.View style={[styles.successCard, {
            opacity: successAnim,
            transform: [{ scale: successAnim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
          }]}>
            <LinearGradient colors={['#00b09b', '#96c93d']} style={styles.successGradient}>
              <Text style={styles.successTitle}>✅ Added!</Text>
              <Text style={styles.successDetail}>
                {CATEGORY_CONFIG[successExpense.category]?.emoji} {successExpense.description}
                {successExpense.merchant ? ` · ${successExpense.merchant}` : ''}
              </Text>
              <Text style={styles.successAmount}>
                {formatAmount(successExpense.amount, successExpense.currency)} · {successExpense.category}
              </Text>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Spending by category horizontal scroll */}
        {categoryTotals.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Spending by Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
              {categoryTotals.map(({ cat, total, emoji, color, light }) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catCard, { backgroundColor: light }, activeCategory === cat && { borderColor: color, borderWidth: 2 }]}
                  onPress={() => setActiveCategory(activeCategory === cat ? null : cat)}
                >
                  <Text style={styles.catEmoji}>{emoji}</Text>
                  <Text style={[styles.catName, { color }]} numberOfLines={1}>{cat}</Text>
                  <Text style={[styles.catAmount, { color }]}>{formatAmount(total)}</Text>
                  <Text style={styles.catCount}>
                    {budgetExpenses.filter((e) => e.category === cat).length} expenses
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Filter chips */}
        {activeCategories.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            <TouchableOpacity
              style={[styles.filterChip, !activeCategory && styles.filterChipActive]}
              onPress={() => setActiveCategory(null)}
            >
              <Text style={[styles.filterChipText, !activeCategory && styles.filterChipTextActive]}>All</Text>
            </TouchableOpacity>
            {activeCategories.map((cat) => {
              const { emoji, color } = CATEGORY_CONFIG[cat] ?? CATEGORY_CONFIG['Other'];
              const isActive = activeCategory === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.filterChip, isActive && { backgroundColor: color, borderColor: color }]}
                  onPress={() => setActiveCategory(isActive ? null : cat)}
                >
                  <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                    {emoji} {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* List title */}
        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            {activeCategory
              ? selectedDateKey
                ? `${activeCategory} on ${formatDateLabel(selectedDateKey)}`
                : activeCategory
              : selectedDateKey
                ? `Expenses on ${formatDateLabel(selectedDateKey)}`
                : timeFilter === 'today'
                  ? "Today's Expenses"
                  : "This Week's Expenses"}
          </Text>
          <Text style={styles.listCount}>{displayed.length} total</Text>
        </View>

        {/* Skeleton or list */}
        {initialLoading ? (
          <View style={styles.listPad}>
            {[1, 2, 3].map((k) => <SkeletonCard key={k} />)}
          </View>
        ) : displayed.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💸</Text>
            <Text style={styles.emptyTitle}>No expenses yet</Text>
            <Text style={styles.emptySub}>Type above to add your first one!</Text>
          </View>
        ) : (
          <View style={styles.listPad}>
            {displayed.map((item) => (
              <SwipeableCard key={item.id} item={item} onDelete={() => handleDelete(item.id)} />
            ))}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setShowInput(true)} activeOpacity={0.85}>
        <LinearGradient colors={['#FF7A59', '#FFB347']} style={styles.fabGradient}>
          <Text style={styles.fabIcon}>+</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Calendar Modal */}
      <Modal visible={showCalendarPicker} transparent animationType="fade" onRequestClose={() => setShowCalendarPicker(false)}>
        <TouchableWithoutFeedback onPress={() => setShowCalendarPicker(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <View style={styles.calendarModalWrapper}>
          <View style={styles.calendarModal}>
            {/* Modal Header */}
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.calendarModalHeader}>
              <View style={styles.calendarModalHandle} />
              <Text style={styles.calendarModalMonth}>{monthLabel}</Text>
              <Text style={styles.calendarModalSub}>Tap a day to filter expenses</Text>
            </LinearGradient>

            {/* Weekday labels */}
            <View style={styles.calendarWeekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
                <Text key={i} style={styles.calendarWeekday}>{d}</Text>
              ))}
            </View>

            {/* Day grid */}
            <View style={styles.calendarGrid}>
              {calendarDays.map((day, index) => {
                if (!day) return <View key={`b-${index}`} style={styles.calendarCell} />;
                const spend = calendarSpendByDay[day.dateKey] ?? 0;
                const isSelected = selectedDateKey === day.dateKey;
                const isToday = day.dateKey === getLocalDateKey(new Date());
                return (
                  <TouchableOpacity
                    key={day.dateKey}
                    style={[
                      styles.calendarCell,
                      isToday && styles.calendarCellToday,
                      spend > 0 && !isSelected && styles.calendarCellActive,
                      isSelected && styles.calendarCellSelected,
                    ]}
                    onPress={() => {
                      setSelectedDateKey(day.dateKey);
                      setShowCalendarPicker(false);
                      setActiveCategory(null);
                    }}
                    activeOpacity={0.75}
                  >
                    <Text style={[
                      styles.calendarDayText,
                      isToday && styles.calendarDayTextToday,
                      spend > 0 && !isSelected && styles.calendarDayTextActive,
                      isSelected && styles.calendarDayTextSelected,
                    ]}>
                      {day.dayNumber}
                    </Text>
                    {spend > 0 ? (
                      <View style={[styles.calendarDot, isSelected && styles.calendarDotSelected]} />
                    ) : null}
                    {spend > 0 && isSelected ? (
                      <Text style={styles.calendarSpendTextSelected}>
                        {formatAmount(spend)}
                      </Text>
                    ) : spend > 0 ? (
                      <Text style={styles.calendarSpendText}>{formatAmount(spend)}</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Footer */}
            <View style={styles.calendarFooter}>
              <Text style={styles.calendarHintText}>🟣 Days with spending highlighted</Text>
              {selectedDateKey && (
                <TouchableOpacity onPress={() => { setSelectedDateKey(null); setShowCalendarPicker(false); }}>
                  <Text style={styles.calendarClearBtn}>Clear filter</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Expense Bottom Sheet */}
      <Modal visible={showInput} transparent animationType="none" onRequestClose={() => setShowInput(false)}>
        <TouchableWithoutFeedback onPress={() => setShowInput(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.sheetWrapper}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Add Expense</Text>
            <Text style={styles.sheetHint}>Describe it naturally — AI does the rest</Text>
            <View style={styles.sheetInputRow}>
              <TextInput
                style={styles.sheetInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder='e.g. "Lunch at Taj 850"'
                placeholderTextColor="#aaa"
                returnKeyType="done"
                onSubmitEditing={handleAdd}
                autoFocus
                editable={!loading}
              />
            </View>
            <TouchableOpacity
              style={[styles.sheetAddBtn, (!inputText.trim() || loading) && styles.sheetAddBtnDisabled]}
              onPress={handleAdd}
              disabled={!inputText.trim() || loading}
            >
              <LinearGradient colors={['#FF7A59', '#FFB347']} style={styles.sheetAddGradient}>
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.sheetAddText}>Add Expense ✦</Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F6FB' },

  // Header
  header: { paddingTop: 55, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  greeting: { fontSize: 18, fontWeight: '800', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.65)', marginTop: 2 },
  avatarBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '800', fontSize: 18 },
  // Unified toggle (Today / This Week / 📅 Date)
  unifiedToggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 3, marginBottom: 14 },
  unifiedOption: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 10 },
  unifiedOptionActive: { backgroundColor: '#fff' },
  unifiedOptionText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  unifiedOptionTextActive: { color: '#667eea', fontWeight: '700' },
  calendarTrigger: { minWidth: 52, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  calendarTriggerActive: { backgroundColor: '#fff' },
  calendarTriggerIcon: { fontSize: 12, fontWeight: '800', color: '#fff' },
  calendarTriggerIconActive: { color: '#667eea' },
  calendarSummaryPill: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 14 },
  calendarSummaryText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  calendarSummaryClear: { fontSize: 12, fontWeight: '800', color: '#fff' },
  totalAmount: { fontSize: 40, fontWeight: '800', color: '#fff' },
  totalSub: { fontSize: 13, color: 'rgba(255,255,255,0.65)', marginTop: 2, marginBottom: 16 },
  budgetSection: { marginBottom: 12 },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  budgetLabel: { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '600' },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  budgetPct: { fontSize: 12, fontWeight: '700', marginTop: 5 },
  breakdownBar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', gap: 1, marginTop: 4 },
  breakdownSegment: { height: '100%' },

  // Input
  inputSection: { marginHorizontal: 16, marginTop: 12, marginBottom: 16 },
  inputSectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingHorizontal: 4 },
  inputBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#667eea', alignItems: 'center', justifyContent: 'center', shadowColor: '#667eea', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 4 },
  inputBadgeText: { color: '#fff', fontSize: 22, fontWeight: '800', lineHeight: 24 },
  inputSectionCopy: { marginLeft: 10, flex: 1 },
  inputSectionTitle: { fontSize: 16, fontWeight: '800', color: '#24324A' },
  inputSectionHint: { fontSize: 12, color: '#7B8698', marginTop: 2 },
  inputCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 20, padding: 8, borderWidth: 1, borderColor: '#E8ECF4', shadowColor: '#667eea', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.14, shadowRadius: 18, elevation: 7, gap: 8 },
  textInput: { flex: 1, paddingHorizontal: 16, paddingVertical: 14, fontSize: 16, color: '#333' },
  addButton: { borderRadius: 16, overflow: 'hidden', minWidth: 104 },
  addButtonDisabled: { opacity: 0.78 },
  addGradient: { minWidth: 104, paddingHorizontal: 18, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  addButtonIcon: { color: '#fff', fontWeight: '900', fontSize: 20, marginRight: 6, lineHeight: 20 },
  addButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },

  // Calendar
  calendarCard: { marginHorizontal: 16, marginBottom: 14, backgroundColor: '#fff', borderRadius: 22, padding: 16, shadowColor: '#667eea', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 4 },
  calendarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12, gap: 10 },
  calendarTitle: { fontSize: 16, fontWeight: '800', color: '#24324A' },
  calendarSubtitle: { fontSize: 12, color: '#7B8698', marginTop: 2 },
  calendarMonth: { fontSize: 13, fontWeight: '700', color: '#667eea' },
  calendarWeekRow: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 16, marginBottom: 6 },
  calendarWeekday: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#9AA3B2', letterSpacing: 0.3 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 4 },
  calendarCell: { width: '13%', minHeight: 54, borderRadius: 14, backgroundColor: '#F6F8FC', alignItems: 'center', justifyContent: 'center', paddingVertical: 6 },
  calendarCellActive: { backgroundColor: '#EEF2FF' },
  calendarCellSelected: { backgroundColor: '#667eea', shadowColor: '#667eea', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 4 },
  calendarCellToday: { borderWidth: 2, borderColor: '#A29BFE' },
  calendarDayText: { fontSize: 14, fontWeight: '600', color: '#445066' },
  calendarDayTextActive: { color: '#667eea', fontWeight: '700' },
  calendarDayTextSelected: { color: '#fff', fontWeight: '800' },
  calendarSpendText: { fontSize: 8, fontWeight: '700', color: '#667eea', marginTop: 2 },
  calendarSpendTextSelected: { fontSize: 8, fontWeight: '700', color: '#fff', marginTop: 2 },
  calendarHintText: { fontSize: 12, color: '#9AA3B2' },

  // Success
  successCard: { marginHorizontal: 16, borderRadius: 16, overflow: 'hidden', marginBottom: 8, shadowColor: '#00b09b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4 },
  successGradient: { padding: 16 },
  successTitle: { fontSize: 15, fontWeight: '800', color: '#fff', marginBottom: 4 },
  successDetail: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  successAmount: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4, fontWeight: '600' },

  // Category scroll
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', paddingHorizontal: 16, marginTop: 8, marginBottom: 10 },
  categoryScroll: { paddingHorizontal: 16, gap: 10 },
  catCard: { width: 110, borderRadius: 16, padding: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  catEmoji: { fontSize: 26, marginBottom: 6 },
  catName: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3, textAlign: 'center' },
  catAmount: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  catCount: { fontSize: 11, color: '#aaa', marginTop: 2 },

  // Filter chips
  filterScroll: { paddingHorizontal: 16, gap: 8, paddingVertical: 12 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#E0E0E0' },
  filterChipActive: { backgroundColor: '#667eea', borderColor: '#667eea' },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#666' },
  filterChipTextActive: { color: '#fff' },

  // List
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8 },
  listTitle: { fontSize: 17, fontWeight: '700', color: '#333' },
  listCount: { fontSize: 13, color: '#aaa' },
  listPad: { paddingHorizontal: 16, gap: 10 },

  // Swipeable card
  swipeWrapper: { position: 'relative', borderRadius: 16, overflow: 'hidden' },
  deleteBackground: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 80, backgroundColor: '#FF6B6B', alignItems: 'center', justifyContent: 'center', borderRadius: 16 },
  deleteText: { color: '#fff', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  expenseCard: { borderRadius: 16 },
  cardInner: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  categoryBar: { width: 4, height: '100%', borderRadius: 2 },
  emojiCircle: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  emojiText: { fontSize: 22 },
  expenseInfo: { flex: 1 },
  categoryLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  descText: { fontSize: 15, fontWeight: '600', color: '#222', marginTop: 2 },
  originalText: { fontSize: 11, color: '#aaa', marginTop: 2, fontStyle: 'italic' },
  timeText: { fontSize: 12, color: '#aaa', marginTop: 3 },
  expenseRight: { alignItems: 'flex-end', gap: 8 },
  amountText: { fontSize: 17, fontWeight: '800' },
  deleteBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#FFE5E5', alignItems: 'center', justifyContent: 'center' },
  deleteBtnText: { fontSize: 10, color: '#FF6B6B', fontWeight: '700' },

  // Skeleton
  skeletonCard: { backgroundColor: '#E0E0E0', borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  skeletonCircle: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#ccc' },
  skeletonLines: { flex: 1, gap: 8 },
  skeletonLineShort: { height: 10, width: '40%', backgroundColor: '#ccc', borderRadius: 5 },
  skeletonLineLong: { height: 14, width: '70%', backgroundColor: '#ccc', borderRadius: 5 },

  // Empty
  emptyState: { alignItems: 'center', marginTop: 50 },
  emptyIcon: { fontSize: 52, marginBottom: 14 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#444' },
  emptySub: { fontSize: 14, color: '#aaa', marginTop: 6 },

  // Calendar Modal
  calendarModalWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  calendarModal: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', paddingBottom: 36 },
  calendarModalHeader: { paddingTop: 16, paddingBottom: 20, paddingHorizontal: 24, alignItems: 'center' },
  calendarModalHandle: { width: 40, height: 4, backgroundColor: 'rgba(255,255,255,0.4)', borderRadius: 2, marginBottom: 16 },
  calendarModalMonth: { fontSize: 22, fontWeight: '800', color: '#fff' },
  calendarModalSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  calendarDayTextToday: { color: '#667eea', fontWeight: '800' },
  calendarDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#667eea', marginTop: 3 },
  calendarDotSelected: { backgroundColor: '#fff' },
  calendarFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16 },
  calendarClearBtn: { fontSize: 13, fontWeight: '700', color: '#667eea' },

  // FAB
  fab: { position: 'absolute', bottom: 32, right: 24, borderRadius: 32, shadowColor: '#FF7A59', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  fabGradient: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  fabIcon: { fontSize: 32, color: '#fff', fontWeight: '300', lineHeight: 38 },

  // Bottom sheet
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 40 },
  sheetHandle: { width: 40, height: 4, backgroundColor: '#E0E0E0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: '#1a1a2e', marginBottom: 4 },
  sheetHint: { fontSize: 13, color: '#999', marginBottom: 20 },
  sheetInputRow: { backgroundColor: '#F4F6FB', borderRadius: 14, paddingHorizontal: 16, marginBottom: 16 },
  sheetInput: { fontSize: 16, color: '#333', paddingVertical: 14 },
  sheetAddBtn: { borderRadius: 14, overflow: 'hidden' },
  sheetAddBtnDisabled: { opacity: 0.5 },
  sheetAddGradient: { paddingVertical: 16, alignItems: 'center' },
  sheetAddText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
