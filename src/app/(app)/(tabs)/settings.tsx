import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { PressScale } from '@/components/press-scale';
import { Screen } from '@/components/screen';
import { useTheme } from '@/context/theme-context';
import { useTransactions } from '@/context/transactions-context';
import { buildCsv, shareCsv } from '@/lib/export';
import { hapticImpact, hapticSuccess, hapticWarning } from '@/lib/haptics';
import { monthKeyString } from '@/lib/month';
import { supabase } from '@/lib/supabase';
import { GLOW, type ThemeMode } from '@/lib/theme';
import { CATEGORIES, categoryColor } from '@/lib/types';

const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];

function parseAmount(raw: string): number {
  return Number.parseFloat(raw.replace(',', '.').trim());
}

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const { profile, updateProfile, monthTransactions, selectedMonth, transactions } =
    useTransactions();

  const [email, setEmail] = useState<string | null>(null);
  const [initialBalance, setInitialBalance] = useState('');
  const [budget, setBudget] = useState('');

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
  }, []);

  const profileId = profile?.id ?? null;
  const [syncedProfileId, setSyncedProfileId] = useState<string | null>(null);
  if (profile && profileId !== syncedProfileId) {
    setSyncedProfileId(profileId);
    setInitialBalance(String(profile.initial_balance ?? 0).replace('.', ','));
    setBudget(
      profile.monthly_budget != null ? String(profile.monthly_budget).replace('.', ',') : ''
    );
  }

  const budgetCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of CATEGORIES) {
      if (!seen.has(c)) {
        seen.add(c);
        list.push(c);
      }
    }
    for (const t of transactions) {
      if (t.category && !seen.has(t.category)) {
        seen.add(t.category);
        list.push(t.category);
      }
    }
    return list;
  }, [transactions]);

  const [budgetsDraft, setBudgetsDraft] = useState<Record<string, string> | null>(null);
  if (profile && budgetsDraft === null) {
    const seeded: Record<string, string> = {};
    const stored = profile.category_budgets ?? {};
    for (const c of budgetCategories) {
      const value = stored[c];
      seeded[c] = value != null ? String(value).replace('.', ',') : '';
    }
    setBudgetsDraft(seeded);
  }
  const missingBudgetCategories = budgetsDraft
    ? budgetCategories.filter((c) => !(c in budgetsDraft))
    : [];
  if (missingBudgetCategories.length > 0) {
    setBudgetsDraft((prev) => {
      const next = { ...(prev ?? {}) };
      for (const c of missingBudgetCategories) next[c] = '';
      return next;
    });
  }

  const saveInitialBalance = async () => {
    const value = parseAmount(initialBalance);
    if (!Number.isFinite(value)) {
      Alert.alert('Valor no válido', 'Introduce un número válido.');
      return;
    }
    const { error } = await updateProfile({ initial_balance: value });
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    hapticSuccess();
    Alert.alert('Guardado', 'Saldo inicial actualizado.');
  };

  const saveBudget = async () => {
    const trimmed = budget.trim();
    const value = trimmed === '' ? null : parseAmount(trimmed);
    if (value !== null && (!Number.isFinite(value) || value <= 0)) {
      Alert.alert('Valor no válido', 'Introduce un importe mayor que cero o déjalo vacío.');
      return;
    }
    const { error } = await updateProfile({ monthly_budget: value });
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    hapticSuccess();
    Alert.alert('Guardado', value === null ? 'Presupuesto eliminado.' : 'Presupuesto actualizado.');
  };

  const saveCategoryBudgets = async () => {
    const next: Record<string, number> = {};
    const invalid: string[] = [];
    for (const category of budgetCategories) {
      const raw = (budgetsDraft?.[category] ?? '').trim();
      if (raw === '') continue;
      const value = parseAmount(raw);
      if (!Number.isFinite(value) || value <= 0) {
        invalid.push(category);
        continue;
      }
      next[category] = Math.round(value * 100) / 100;
    }
    if (invalid.length > 0) {
      hapticWarning();
      Alert.alert('Valor no válido', `Revisa el límite de: ${invalid.join(', ')}.`);
      return;
    }
    const { error } = await updateProfile({
      category_budgets: Object.keys(next).length > 0 ? next : null,
    });
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    hapticSuccess();
    Alert.alert('Guardado', 'Límites por categoría actualizados.');
  };

  const exportCsv = async () => {
    if (monthTransactions.length === 0) {
      Alert.alert('Nada que exportar', 'No hay movimientos en el mes seleccionado.');
      return;
    }
    try {
      const csv = buildCsv(monthTransactions);
      await shareCsv(`movimientos-${monthKeyString(selectedMonth)}.csv`, csv);
      hapticImpact();
    } catch (exportError) {
      Alert.alert('Error al exportar', String(exportError));
    }
  };

  return (
    <Screen>
      <Text style={[styles.brand, { color: colors.textMuted }]}>Ajustes</Text>
      {email ? <Text style={[styles.email, { color: colors.text }]}>{email}</Text> : null}

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Saldo inicial</Text>
        <Text style={[styles.cardHint, { color: colors.textMuted }]}>
          Dinero con el que empezaste antes de registrar movimientos.
        </Text>
        <View style={styles.inlineRow}>
          <TextInput
            style={[
              styles.input,
              styles.flex,
              { backgroundColor: colors.cardAlt, borderColor: colors.border, color: colors.text },
            ]}
            value={initialBalance}
            onChangeText={setInitialBalance}
            keyboardType="decimal-pad"
            placeholder="0,00"
            placeholderTextColor={colors.textFaint}
          />
          <PressScale
            accessibilityRole="button"
            style={[styles.smallButton, { backgroundColor: colors.primary }]}
            onPress={() => void saveInitialBalance()}>
            <Text style={styles.smallButtonText}>Guardar</Text>
          </PressScale>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Presupuesto mensual</Text>
        <Text style={[styles.cardHint, { color: colors.textMuted }]}>
          Límite de gasto del mes. Déjalo vacío para desactivarlo.
        </Text>
        <View style={styles.inlineRow}>
          <TextInput
            style={[
              styles.input,
              styles.flex,
              { backgroundColor: colors.cardAlt, borderColor: colors.border, color: colors.text },
            ]}
            value={budget}
            onChangeText={setBudget}
            keyboardType="decimal-pad"
            placeholder="Sin límite"
            placeholderTextColor={colors.textFaint}
          />
          <PressScale
            accessibilityRole="button"
            style={[styles.smallButton, { backgroundColor: colors.primary }]}
            onPress={() => void saveBudget()}>
            <Text style={styles.smallButtonText}>Guardar</Text>
          </PressScale>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Límites por categoría</Text>
        <Text style={[styles.cardHint, { color: colors.textMuted }]}>
          Tope mensual de gasto por categoría, por ejemplo la de Ocio con 100. Déjalo vacío para no
          limitarla. Los verás también en Métricas.
        </Text>
        <View style={styles.budgetRows}>
          {budgetCategories.map((category) => (
            <View key={category} style={styles.budgetRow}>
              <View style={[styles.budgetDot, { backgroundColor: categoryColor(category) }]} />
              <Text style={[styles.budgetCategory, { color: colors.text }]} numberOfLines={1}>
                {category}
              </Text>
              <TextInput
                style={[
                  styles.budgetInput,
                  { backgroundColor: colors.cardAlt, borderColor: colors.border, color: colors.text },
                ]}
                value={budgetsDraft?.[category] ?? ''}
                onChangeText={(text) =>
                  setBudgetsDraft((prev) => ({ ...(prev ?? {}), [category]: text }))
                }
                keyboardType="decimal-pad"
                placeholder="Sin límite"
                placeholderTextColor={colors.textFaint}
              />
            </View>
          ))}
        </View>
        <PressScale
          accessibilityRole="button"
          style={[styles.smallButton, { backgroundColor: colors.primary }]}
          onPress={() => void saveCategoryBudgets()}>
          <Text style={styles.smallButtonText}>Guardar límites</Text>
        </PressScale>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Tema</Text>
        <View style={styles.modeRow}>
          {THEME_MODES.map((item) => {
            const selected = mode === item.value;
            return (
              <PressScale
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.modeButton,
                  {
                    backgroundColor: selected ? colors.primary : colors.cardAlt,
                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setMode(item.value)}>
                <Text
                  style={[
                    styles.modeText,
                    { color: selected ? colors.primaryText : colors.textMuted },
                  ]}>
                  {item.label}
                </Text>
              </PressScale>
            );
          })}
        </View>
      </View>

      <PressScale
        accessibilityRole="button"
        style={[styles.wideButton, { borderColor: colors.border, backgroundColor: colors.card }]}
        onPress={() => void exportCsv()}>
        <Text style={[styles.wideButtonText, { color: colors.text }]}>
          Exportar movimientos del mes (CSV)
        </Text>
      </PressScale>

      <PressScale
        accessibilityRole="button"
        style={[styles.wideButton, { borderColor: colors.expense, backgroundColor: colors.card }]}
        onPress={() => void supabase.auth.signOut()}>
        <Text style={[styles.wideButtonText, { color: colors.expense }]}>Cerrar sesión</Text>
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
  email: {
    fontSize: 16,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardHint: {
    fontSize: 12,
    lineHeight: 17,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  flex: {
    flex: 1,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
  },
  smallButton: {
    borderRadius: 12,
    borderCurve: 'continuous',
    paddingHorizontal: 18,
    paddingVertical: 13,
    alignItems: 'center',
    boxShadow: GLOW.button,
  },
  smallButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 14,
  },
  budgetRows: {
    gap: 10,
    marginTop: 4,
  },
  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  budgetDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  budgetCategory: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  budgetInput: {
    width: 104,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    textAlign: 'right',
    borderWidth: 1,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  modeButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  wideButton: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  wideButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
