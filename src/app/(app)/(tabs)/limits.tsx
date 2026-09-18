import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';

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
import { categoryColor, type Transaction } from '@/lib/types';

export default function LimitsScreen() {
  const router$ = router;
  const { colors } = useTheme();
  const {
    selectedMonth,
    setSelectedMonth,
    monthTransactions,
    profile,
    loading,
    deleteTransaction,
  } = useTransactions();

  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const totalsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of monthTransactions) {
      if (t.type !== 'expense') continue;
      const key = t.category ?? 'Otros';
      map.set(key, (map.get(key) ?? 0) + Number(t.amount));
    }
    return map;
  }, [monthTransactions]);

  const categories = useMemo(() => {
    const names = new Set<string>([
      ...totalsMap.keys(),
      ...Object.keys(profile?.category_budgets ?? {}),
    ]);
    return [...names]
      .map((name) => ({ name, total: totalsMap.get(name) ?? 0 }))
      .sort((a, b) => b.total - a.total);
  }, [totalsMap, profile]);

  if (categoryFilter !== null && !categories.some((c) => c.name === categoryFilter)) {
    setCategoryFilter(null);
  }

  const totalExpense = useMemo(
    () =>
      monthTransactions.reduce(
        (acc, t) => (t.type === 'expense' ? acc + Number(t.amount) : acc),
        0
      ),
    [monthTransactions]
  );

  const budget = profile?.monthly_budget ?? null;
  const budgetUsed = budget && budget > 0 ? totalExpense / budget : null;
  const budgetColor =
    budgetUsed === null
      ? colors.primary
      : budgetUsed >= 1
        ? colors.expense
        : budgetUsed >= 0.8
          ? colors.warning
          : colors.income;

  const categoryBudgets = profile?.category_budgets ?? null;

  const selectedCategory = categoryFilter
    ? categories.find((c) => c.name === categoryFilter) ?? null
    : null;

  const selectedTransactions = useMemo(
    () =>
      categoryFilter
        ? monthTransactions.filter(
            (t) => t.type === 'expense' && t.category === categoryFilter
          )
        : [],
    [monthTransactions, categoryFilter]
  );

  const requestDelete = (transaction: Transaction) => {
    Alert.alert(
      'Borrar movimiento',
      '¿Seguro que quieres borrarlo? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar',
          style: 'destructive',
          onPress: () => {
            void deleteTransaction(transaction.id).then(({ error }) => {
              if (error) {
                Alert.alert('Error', error);
                return;
              }
              hapticImpact();
            });
          },
        },
      ]
    );
  };

  return (
    <Screen>
      <Text style={[styles.brand, { color: colors.textMuted }]}>Gastos y límites</Text>

      <MonthSelector value={selectedMonth} onChange={setSelectedMonth} />

      <View style={[styles.hero,
        {
          backgroundColor: colors.primary,
          experimental_backgroundImage: heroGradient(colors),
          boxShadow: GLOW.hero,
          borderColor: colors.accent
        }]}>
        <Text style={styles.heroLabel}>Gastado este mes</Text>
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <AnimatedNumber
            value={totalExpense}
            format={formatEuros}
            style={styles.heroValue}
          />
        )}
        <Text style={styles.heroSub}>
          {monthTransactions.length} movimiento{monthTransactions.length === 1 ? '' : 's'}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.header}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Presupuesto del mes</Text>
          <Text style={[styles.cardValue, { color: budget ? budgetColor : colors.textMuted }]}>
            {budget ? formatEuros(budget) : 'Sin límite'}
          </Text>
        </View>
        {budget ? (
          <>
            <ProgressBar percent={budgetUsed ?? 0} color={budgetColor} />
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>
              {totalExpense > budget
                ? `Te has pasado ${formatEuros(totalExpense - budget)}`
                : `Gastado ${formatEuros(totalExpense)} de ${formatEuros(budget)} · quedan ${formatEuros(budget - totalExpense)}`}
            </Text>
          </>
        ) : (
          <Text style={[styles.cardHint, { color: colors.textFaint }]}>
            Pon tu tope mensual en Ajustes para ver el progreso aquí.
          </Text>
        )}
      </View>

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
            Ver todo
          </Text>
        </PressScale>
        {categories.map(({ name }) => {
          const selected = categoryFilter === name;
          return (
            <PressScale
              key={name}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected ? colors.text : colors.card,
                  borderColor: selected ? colors.text : colors.border,
                },
              ]}
              onPress={() => setCategoryFilter(selected ? null : name)}>
              <View style={[styles.dot, { backgroundColor: categoryColor(name) }]} />
              <Text
                style={[
                  styles.filterChipText,
                  { color: selected ? colors.background : colors.textMuted },
                ]}>
                {name}
              </Text>
            </PressScale>
          );
        })}
      </View>

      {selectedCategory ? (
        <View style={styles.detail}>
          <View style={[styles.card, { backgroundColor: colors.card }]}>
            <View style={styles.detailHeader}>
              <View style={[styles.dotLarge, { backgroundColor: categoryColor(selectedCategory.name) }]} />
              <View style={styles.detailInfo}>
                <Text style={[styles.detailName, { color: colors.text }]}>
                  {selectedCategory.name}
                </Text>
                <Text style={[styles.detailAmount, { color: colors.text }]}>
                  {formatEuros(selectedCategory.total)}
                </Text>
              </View>
              <PressScale
                accessibilityRole="button"
                style={[styles.miniButton, { borderColor: colors.border }]}
                onPress={() => router$.navigate('/settings')}>
                <Text style={[styles.miniButtonText, { color: colors.textMuted }]}>
                  {categoryBudgets?.[selectedCategory.name] ? 'Ajustar tope' : 'Poner tope'}
                </Text>
              </PressScale>
            </View>
            {(() => {
              const catBudget = categoryBudgets?.[selectedCategory.name];
              if (!catBudget) return null;
              const ratio = selectedCategory.total / catBudget;
              const color = ratio >= 1 ? colors.expense : ratio >= 0.8 ? colors.warning : colors.income;
              const remaining = catBudget - selectedCategory.total;
              return (
                <>
                  <ProgressBar percent={ratio} color={color} />
                  <Text style={[styles.cardSub, { color: remaining >= 0 ? colors.textMuted : colors.expense }]}>
                    {remaining >= 0
                      ? `Límite ${formatEuros(catBudget)} · quedan ${formatEuros(remaining)}`
                      : `Límite ${formatEuros(catBudget)} · te has pasado ${formatEuros(-remaining)}`}
                  </Text>
                </>
              );
            })()}
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Movimientos de {selectedCategory.name}
          </Text>
          {selectedTransactions.length === 0 ? (
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Text style={[styles.cardHint, { color: colors.textFaint }]}>
                No hay gastos en esta categoría este mes.
              </Text>
            </View>
          ) : (
            <View style={styles.list}>
              {selectedTransactions.map((transaction, index) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  onPress={() => router$.push(`/edit?id=${transaction.id}`)}
                  onRequestDelete={() => requestDelete(transaction)}
                />
              ))}
            </View>
          )}
        </View>
      ) : categories.length === 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Text style={[styles.cardHint, { color: colors.textFaint }]}>
            No hay gastos este mes. Los límites por categoría que definas en Ajustes también
            aparecerán aquí.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {categories.map(({ name, total }) => {
            const catBudget = categoryBudgets?.[name];
            const ratio = catBudget && catBudget > 0 ? total / catBudget : null;
            const barColor =
              ratio === null
                ? colors.primary
                : ratio >= 1
                  ? colors.expense
                  : ratio >= 0.8
                    ? colors.warning
                    : colors.income;
            const remaining = catBudget !== undefined ? catBudget - total : null;
            return (
              <PressScale
                key={name}
                accessibilityRole="button"
                style={[styles.categoryRow, { backgroundColor: colors.card }]}
                onPress={() => setCategoryFilter(name)}>
                <View style={[styles.dot, { backgroundColor: categoryColor(name) }]} />
                <View style={styles.categoryRowInfo}>
                  <View style={styles.categoryRowHeader}>
                    <Text style={[styles.categoryName, { color: colors.text }]} numberOfLines={1}>
                      {name}
                    </Text>
                    <Text style={[styles.categoryAmount, { color: colors.text }]}>
                      {formatEuros(total)}
                    </Text>
                  </View>
                  {ratio !== null && remaining !== null ? (
                    <>
                      <ProgressBar percent={ratio} color={barColor} />
                      <Text style={[styles.cardSub, { color: remaining >= 0 ? colors.textMuted : colors.expense }]}>
                        {remaining >= 0
                          ? `Límite ${formatEuros(catBudget ?? 0)} · quedan ${formatEuros(remaining)}`
                          : `Te has pasado ${formatEuros(-remaining)}`}
                      </Text>
                    </>
                  ) : (
                    <Text style={[styles.cardSub, { color: colors.textFaint }]}>
                      {catBudget !== undefined ? 'Límite por definir' : 'Ver detalle'} · toca para ver
                    </Text>
                  )}
                </View>
              </PressScale>
            );
          })}
        </View>
      )}

      <PressScale
        accessibilityRole="button"
        style={[styles.action, { backgroundColor: colors.primary, boxShadow: GLOW.button }]}
        onPress={() => router$.navigate('/settings')}>
        <Text style={styles.actionText}>Configurar límites en Ajustes</Text>
      </PressScale>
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
  hero: {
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
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardValue: {
    fontSize: 18,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  cardSub: {
    fontSize: 12,
    fontWeight: '500',
  },
  cardHint: {
    fontSize: 13,
    lineHeight: 18,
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
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  list: {
    gap: 8,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    padding: 14,
  },
  categoryRowInfo: {
    flex: 1,
    gap: 6,
  },
  categoryRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  categoryName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryAmount: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  detail: {
    gap: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dotLarge: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  detailInfo: {
    flex: 1,
    gap: 2,
  },
  detailName: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailAmount: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  miniButton: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  miniButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },
  action: {
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 4,
  },
  actionText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});