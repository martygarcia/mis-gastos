import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { AnimatedNumber } from '@/components/animated-number';
import { MonthSelector } from '@/components/month-selector';
import { PressScale } from '@/components/press-scale';
import { ProgressBar } from '@/components/progress-bar';
import { Screen } from '@/components/screen';
import { TransactionRow } from '@/components/transaction-row';
import { useTheme } from '@/context/theme-context';
import { useTransactions } from '@/context/transactions-context';
import { formatEuros } from '@/lib/format';
import { GLOW, heroGradient } from '@/lib/theme';
import { hapticImpact } from '@/lib/haptics';
import { CATEGORIES, categoryColor, isPresetCategory, type Transaction } from '@/lib/types';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    selectedMonth,
    setSelectedMonth,
    monthTransactions,
    transactions,
    profile,
    loading,
    error,
    refresh,
    deleteTransaction,
  } = useTransactions();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const metrics = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of monthTransactions) {
      const value = Number(t.amount);
      if (t.type === 'income') income += value;
      else expense += value;
    }
    const initial = Number(profile?.initial_balance ?? 0);
    const monthFlow = income - expense;
    const balance = initial + monthFlow;
    const savingsRate = income > 0 ? (monthFlow / income) * 100 : null;
    return { income, expense, balance, monthFlow, initial, savingsRate };
  }, [monthTransactions, profile]);

  const filtered = useMemo(() => {
    const text = query.trim().toLowerCase();
    return monthTransactions.filter((t) => {
      if (categoryFilter && t.category !== categoryFilter) return false;
      if (!text) return true;
      return (
        (t.description ?? '').toLowerCase().includes(text) ||
        (t.category ?? '').toLowerCase().includes(text)
      );
    });
  }, [monthTransactions, query, categoryFilter]);

  const customCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const t of transactions) {
      const c = t.category;
      if (!c || isPresetCategory(c) || seen.has(c)) continue;
      seen.add(c);
      list.push(c);
    }
    return list;
  }, [transactions]);

  const budget = profile?.monthly_budget ?? null;
  const budgetUsed = budget && budget > 0 ? metrics.expense / budget : null;
  const budgetColor =
    budgetUsed === null
      ? colors.primary
      : budgetUsed >= 1
        ? colors.expense
        : budgetUsed >= 0.8
          ? colors.warning
          : colors.income;

  const onRefresh = () => {
    setRefreshing(true);
    void refresh().finally(() => setRefreshing(false));
  };

  const requestDelete = (transaction: Transaction) => {
    Alert.alert('Borrar movimiento', '¿Seguro que quieres borrarlo? Esta acción no se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: () => {
          void deleteTransaction(transaction.id).then(({ error: deleteError }) => {
            if (deleteError) {
              Alert.alert('Error', deleteError);
              return;
            }
            hapticImpact();
          });
        },
      },
    ]);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Text style={[styles.brand, { color: colors.textMuted }]}>Mis Gastos</Text>

      <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />

      <View
        style={[
          styles.balanceCard,
          {
            backgroundColor: colors.primary,
            experimental_backgroundImage: heroGradient(colors),
            boxShadow: GLOW.hero,
            borderColor: colors.accent,
          },
        ]}>
        <Text style={styles.balanceLabel}>Disponible este mes</Text>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : error ? (
          <Text style={styles.balanceError}>{error}</Text>
        ) : (
          <>
            {metrics.balance >= 0 ? (
              <AnimatedNumber
                value={metrics.balance}
                format={formatEuros}
                style={styles.balanceValue}
              />
            ) : (
              <Text style={styles.balanceValue}>{formatEuros(metrics.balance)}</Text>
            )}
            <Text style={styles.balanceSub}>Saldo inicial {formatEuros(metrics.initial)}</Text>
          </>
        )}
        {!loading && !error && metrics.expense > metrics.income ? (
          <Text style={styles.balanceWarn}>Cuidado: gastas más de lo que ingresas</Text>
        ) : null}
        {!loading && !error && metrics.savingsRate !== null && metrics.savingsRate >= 0 ? (
          <Text style={styles.balanceRate}>Tasa de ahorro: {metrics.savingsRate.toFixed(0)}%</Text>
        ) : null}
      </View>

      {budget !== null && budgetUsed !== null ? (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <View style={styles.budgetHeader}>
            <Text style={[styles.budgetTitle, { color: colors.text }]}>Presupuesto mensual</Text>
            <Text style={[styles.budgetValue, { color: budgetColor }]}>
              {(budgetUsed * 100).toFixed(0)}%
            </Text>
          </View>
          <ProgressBar percent={budgetUsed} color={budgetColor} />
          <Text style={[styles.budgetSub, { color: colors.textMuted }]}>
            {metrics.expense > budget
              ? `Te has pasado ${formatEuros(metrics.expense - budget)}`
              : `Te quedan ${formatEuros(budget - metrics.expense)} de ${formatEuros(budget)}`}
          </Text>
        </View>
      ) : null}

      <View style={styles.cardsRow}>
        <View style={[styles.card, styles.half, { backgroundColor: colors.incomeBg }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Ingresos</Text>
          <Text style={[styles.cardValue, { color: colors.income }]}>
            {formatEuros(metrics.income)}
          </Text>
        </View>
        <View style={[styles.card, styles.half, { backgroundColor: colors.expenseBg }]}>
          <Text style={[styles.cardLabel, { color: colors.textMuted }]}>Gastos</Text>
          <Text style={[styles.cardValue, { color: colors.expense }]}>
            {formatEuros(metrics.expense)}
          </Text>
        </View>
      </View>

      <TextInput
        style={[
          styles.search,
          { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
        ]}
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar por descripción o categoría"
        placeholderTextColor={colors.textFaint}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.filterRow}>
        <PressScale
          accessibilityRole="button"
          accessibilityState={{ selected: categoryFilter === null }}
          style={[
            styles.filterChip,
            {
              backgroundColor: categoryFilter === null ? colors.text : colors.card,
              borderColor: categoryFilter === null ? colors.text : colors.border,
            },
          ]}
          onPress={() => setCategoryFilter(null)}>
          <Text
            style={[
              styles.filterChipText,
              { color: categoryFilter === null ? colors.background : colors.textMuted },
            ]}>
            Todas
          </Text>
        </PressScale>
        {CATEGORIES.map((category) => {
          const selected = categoryFilter === category;
          return (
            <PressScale
              key={category}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected ? colors.text : colors.card,
                  borderColor: selected ? colors.text : colors.border,
                },
              ]}
              onPress={() => setCategoryFilter(selected ? null : category)}>
              <View style={[styles.filterDot, { backgroundColor: categoryColor(category) }]} />
              <Text
                style={[
                  styles.filterChipText,
                  { color: selected ? colors.background : colors.textMuted },
                ]}>
                {category}
              </Text>
            </PressScale>
          );
        })}
        {customCategories.map((category) => {
          const selected = categoryFilter === category;
          return (
            <PressScale
              key={`custom-${category}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected ? colors.text : colors.card,
                  borderColor: selected ? colors.text : colors.border,
                },
              ]}
              onPress={() => setCategoryFilter(selected ? null : category)}>
              <View style={[styles.filterDot, { backgroundColor: categoryColor(category) }]} />
              <Text
                style={[
                  styles.filterChipText,
                  { color: selected ? colors.background : colors.textMuted },
                ]}>
                {category}
              </Text>
            </PressScale>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Movimientos</Text>

      {loading ? (
        <ActivityIndicator style={styles.listLoading} color={colors.primary} />
      ) : error ? (
        <View style={[styles.empty, { backgroundColor: colors.card }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No se pudieron cargar los movimientos
          </Text>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>{error}</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {monthTransactions.length === 0 ? 'Todavía no hay movimientos' : 'Sin resultados'}
          </Text>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            {monthTransactions.length === 0
              ? 'Añade tu primer ingreso o gasto desde la pestaña Añadir.'
              : 'Prueba con otra búsqueda o filtro.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((transaction, index) => (
            <Animated.View
              key={transaction.id}
              entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(260)}
              layout={LinearTransition}>
              <TransactionRow
                transaction={transaction}
                onPress={() => router.push(`/edit?id=${transaction.id}`)}
                onRequestDelete={() => requestDelete(transaction)}
              />
            </Animated.View>
          ))}
        </View>
      )}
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
  balanceCard: {
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 20,
    gap: 4,
  },
  balanceLabel: {
    color: '#BFDBFE',
    fontSize: 14,
    fontWeight: '600',
  },
  balanceValue: {
    color: '#ffffff',
    fontSize: 40,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  balanceSub: {
    color: '#DBEAFE',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  balanceError: {
    color: '#FDE68A',
    fontSize: 14,
    fontWeight: '600',
  },
  balanceWarn: {
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  balanceRate: {
    color: '#BFDBFE',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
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
  budgetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  budgetValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  budgetSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  search: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  listLoading: {
    marginTop: 16,
  },
  list: {
    gap: 8,
  },
  empty: {
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
});
