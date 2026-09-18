import { useMemo } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AnimatedNumber } from '@/components/animated-number';
import { CategoryBars, type CategoryTotal } from '@/components/category-bars';
import { MonthSelector } from '@/components/month-selector';
import { Screen } from '@/components/screen';
import { YearChart, type MonthDatum } from '@/components/year-chart';
import { useTheme } from '@/context/theme-context';
import { useTransactions } from '@/context/transactions-context';
import { formatEuros } from '@/lib/format';
import { GLOW, heroGradient } from '@/lib/theme';
import {
  currentMonthKey,
  isFutureMonth,
  isInMonth,
  isSameMonth,
  monthKeyString,
  monthsOfYear,
  shiftMonth,
} from '@/lib/month';

export default function MetricsScreen() {
  const { colors } = useTheme();
  const { selectedMonth, setSelectedMonth, monthTransactions, transactions, loading } =
    useTransactions();

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of monthTransactions) {
      const value = Number(t.amount);
      if (t.type === 'income') income += value;
      else expense += value;
    }
    return { income, expense, savings: income - expense };
  }, [monthTransactions]);

  const previousExpense = useMemo(() => {
    const previous = shiftMonth(selectedMonth, -1);
    if (previous.year !== selectedMonth.year) return null;
    return transactions
      .filter((t) => t.type === 'expense' && isInMonth(t.created_at, previous))
      .reduce((acc, t) => acc + Number(t.amount), 0);
  }, [transactions, selectedMonth]);

  const comparison =
    previousExpense !== null && previousExpense > 0
      ? ((totals.expense - previousExpense) / previousExpense) * 100
      : null;

  const dailyAverage = useMemo(() => {
    const now = new Date();
    const current = currentMonthKey();
    const daysInMonth = new Date(selectedMonth.year, selectedMonth.month + 1, 0).getDate();
    let days = daysInMonth;
    if (isSameMonth(selectedMonth, current)) days = now.getDate();
    else if (isFutureMonth(selectedMonth, current)) days = 0;
    return days > 0 ? totals.expense / days : 0;
  }, [selectedMonth, totals.expense]);

  const categoryTotals = useMemo<CategoryTotal[]>(() => {
    const map = new Map<string, number>();
    for (const t of monthTransactions) {
      if (t.type !== 'expense') continue;
      const key = t.category ?? 'Otros';
      map.set(key, (map.get(key) ?? 0) + Number(t.amount));
    }
    return [...map.entries()]
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total);
  }, [monthTransactions]);

  const yearData = useMemo<MonthDatum[]>(() => {
    return monthsOfYear(selectedMonth.year).map((month) => {
      let expense = 0;
      let income = 0;
      for (const t of transactions) {
        if (!isInMonth(t.created_at, month)) continue;
        if (t.type === 'income') income += Number(t.amount);
        else expense += Number(t.amount);
      }
      return { month: month.month, expense, income };
    });
  }, [transactions, selectedMonth.year]);

const comparisonLabel =
    comparison === null
      ? 'Sin gastos el mes anterior'
      : comparison >= 0
        ? `${comparison.toFixed(0)}% más que el mes anterior`
        : `${Math.abs(comparison).toFixed(0)}% menos que el mes anterior`;

  return (
    <Screen>
      <Text style={[styles.brand, { color: colors.textMuted }]}>Métricas</Text>

      <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />

      <Animated.View
        entering={FadeInDown.duration(300)}
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.primary,
            experimental_backgroundImage: heroGradient(colors),
            boxShadow: GLOW.hero,
            borderColor: colors.accent,
          },
        ]}>
        <Text style={styles.heroLabel}>Gastos del mes</Text>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <AnimatedNumber
            value={totals.expense}
            format={formatEuros}
            style={styles.heroValue}
          />
        )}
        <Text style={styles.heroSub}>{comparisonLabel}</Text>
      </Animated.View>

      <View style={styles.cardsRow}>
        <View style={[styles.card, { backgroundColor: colors.incomeBg }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Ingresos</Text>
          <Text style={[styles.cardValue, { color: colors.income }]}>
            {formatEuros(totals.income)}
          </Text>
        </View>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Ahorro</Text>
          <Text
            style={[
              styles.cardValue,
              { color: totals.savings >= 0 ? colors.income : colors.expense },
            ]}>
            {formatEuros(totals.savings)}
          </Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Media de gasto diario</Text>
        <Text style={[styles.cardValue, { color: colors.text }]}>
          {formatEuros(dailyAverage)}
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Gastos por categoría</Text>
      <CategoryBars data={categoryTotals} />

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Evolución del año</Text>
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <YearChart
          data={yearData}
          selectedMonth={selectedMonth.month}
          onSelect={(month) => setSelectedMonth({ year: selectedMonth.year, month })}
        />
        <Text style={[styles.chartHint, { color: colors.textFaint }]}>
          Toca un mes para verlo · {monthKeyString(selectedMonth)}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  heroCard: {
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 20,
    gap: 4,
  },
  heroLabel: {
    color: '#BFDBFE',
    fontSize: 14,
    fontWeight: '600',
  },
  heroValue: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    color: '#DBEAFE',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  card: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  cardValue: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  chartHint: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
