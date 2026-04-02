import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { CATEGORY_CONFIG, theme } from '../theme';
import { Expense, User } from '../types';
import { getExpenses } from '../services/api';

const W = Dimensions.get('window').width;

function formatAmount(amount: number) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function getLast7Days(): string[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });
}

function getLast6Months(): { key: string; label: string }[] {
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - i));
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
    };
  });
}

type Period = 'week' | 'month';

interface Props { user: User; }

export default function StatsScreen({ user }: Props) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('week');

  useEffect(() => {
    getExpenses(user.email)
      .then(setExpenses)
      .finally(() => setLoading(false));
  }, [user.email]);

  // Chart data
  const days = getLast7Days();
  const months = getLast6Months();

  const weekData = days.map(day =>
    expenses.filter(e => e.created_at.startsWith(day)).reduce((s, e) => s + e.amount, 0)
  );
  const monthData = months.map(({ key }) =>
    expenses.filter(e => e.created_at.startsWith(key)).reduce((s, e) => s + e.amount, 0)
  );

  const chartData = period === 'week' ? weekData : monthData;
  const chartLabels = period === 'week'
    ? days.map(d => new Date(d).toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3))
    : months.map(m => m.label);

  const hasData = chartData.some(v => v > 0);
  const safeData = hasData ? chartData : chartData.map(() => 0.01);

  // Top spending by category
  const catTotals = Object.keys(CATEGORY_CONFIG).map(cat => ({
    cat,
    total: expenses.reduce((s, e) => e.category === cat ? s + e.amount : s, 0),
    count: expenses.filter(e => e.category === cat).length,
    ...CATEGORY_CONFIG[cat],
  })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  const grandTotal = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Statistics</Text>
        </View>

        {/* Total */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Spending</Text>
          <Text style={styles.totalAmount}>{formatAmount(grandTotal)}</Text>
          <Text style={styles.totalSub}>All time · {expenses.length} transactions</Text>
        </View>

        {/* Period toggle */}
        <View style={styles.toggle}>
          {(['week', 'month'] as Period[]).map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.toggleOption, period === p && styles.toggleOptionActive]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[styles.toggleText, period === p && styles.toggleTextActive]}>
                {p === 'week' ? 'Week' : 'Month'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Chart */}
        {loading ? (
          <View style={styles.chartPlaceholder}>
            <ActivityIndicator color={theme.primary} />
          </View>
        ) : (
          <View style={styles.chartCard}>
            <LineChart
              data={{ labels: chartLabels, datasets: [{ data: safeData, color: () => theme.primary, strokeWidth: 2.5 }] }}
              width={W - 40}
              height={200}
              chartConfig={{
                backgroundColor: theme.card,
                backgroundGradientFrom: theme.card,
                backgroundGradientTo: theme.card,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(99,102,241,${opacity})`,
                labelColor: () => theme.textSecondary,
                propsForDots: { r: '5', strokeWidth: '2', stroke: theme.primary },
                propsForBackgroundLines: { stroke: theme.divider, strokeDasharray: '' },
              }}
              bezier
              style={styles.chart}
              withInnerLines={true}
              withOuterLines={false}
              withShadow={false}
            />
            {!hasData && (
              <View style={styles.noDataOverlay}>
                <Text style={styles.noDataText}>No data for this period</Text>
              </View>
            )}
          </View>
        )}

        {/* Top Spending */}
        {catTotals.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Top Spending</Text>
            {catTotals.map(({ cat, total, count, emoji, color, glow }) => {
              const pct = grandTotal > 0 ? total / grandTotal : 0;
              return (
                <View key={cat} style={styles.catRow}>
                  <View style={[styles.catIcon, { backgroundColor: glow, borderColor: color + '33' }]}>
                    <Text style={{ fontSize: 20 }}>{emoji}</Text>
                  </View>
                  <View style={styles.catInfo}>
                    <View style={styles.catTopRow}>
                      <Text style={styles.catName}>{cat}</Text>
                      <Text style={[styles.catAmount, { color }]}>{formatAmount(total)}</Text>
                    </View>
                    <View style={styles.catBarTrack}>
                      <View style={[styles.catBarFill, { width: `${pct * 100}%` as any, backgroundColor: color }]} />
                    </View>
                    <Text style={styles.catCount}>{count} transaction{count !== 1 ? 's' : ''} · {Math.round(pct * 100)}%</Text>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {catTotals.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📊</Text>
            <Text style={styles.emptyTitle}>No data yet</Text>
            <Text style={styles.emptySub}>Add expenses to see your stats</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.bg },
  scroll: { paddingHorizontal: 20, paddingTop: 56 },

  header: { marginBottom: 20 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: theme.textPrimary },

  totalCard: {
    backgroundColor: theme.card, borderRadius: 20, padding: 20, marginBottom: 20,
    borderWidth: 1, borderColor: theme.cardBorder, alignItems: 'center',
    shadowColor: theme.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 16,
  },
  totalLabel: { fontSize: 13, color: theme.textSecondary, fontWeight: '600' },
  totalAmount: { fontSize: 38, fontWeight: '800', color: theme.textPrimary, marginTop: 4, letterSpacing: -1 },
  totalSub: { fontSize: 12, color: theme.textMuted, marginTop: 4 },

  toggle: {
    flexDirection: 'row', backgroundColor: theme.card, borderRadius: 12, padding: 4,
    borderWidth: 1, borderColor: theme.cardBorder, marginBottom: 16,
  },
  toggleOption: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  toggleOptionActive: { backgroundColor: theme.primaryLight, borderWidth: 1, borderColor: theme.primary },
  toggleText: { fontSize: 14, fontWeight: '600', color: theme.textSecondary },
  toggleTextActive: { color: theme.primary, fontWeight: '700' },

  chartCard: {
    backgroundColor: theme.card, borderRadius: 20, overflow: 'hidden',
    borderWidth: 1, borderColor: theme.cardBorder, marginBottom: 24,
  },
  chart: { borderRadius: 20 },
  chartPlaceholder: { height: 200, backgroundColor: theme.card, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: theme.cardBorder },
  noDataOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,15,36,0.7)' },
  noDataText: { color: theme.textSecondary, fontSize: 14, fontWeight: '600' },

  sectionTitle: { fontSize: 18, fontWeight: '800', color: theme.textPrimary, marginBottom: 14 },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: theme.card, borderRadius: 18, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.cardBorder },
  catIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  catInfo: { flex: 1 },
  catTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  catName: { fontSize: 14, fontWeight: '700', color: theme.textPrimary },
  catAmount: { fontSize: 15, fontWeight: '800' },
  catBarTrack: { height: 5, backgroundColor: theme.divider, borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
  catBarFill: { height: '100%', borderRadius: 3 },
  catCount: { fontSize: 11, color: theme.textMuted },

  emptyState: { alignItems: 'center', paddingTop: 48 },
  emptyIcon: { fontSize: 52, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: theme.textPrimary },
  emptySub: { fontSize: 14, color: theme.textMuted, marginTop: 6 },
});
