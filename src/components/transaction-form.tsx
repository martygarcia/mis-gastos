import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PressScale } from '@/components/press-scale';
import { useTheme } from '@/context/theme-context';
import { hapticWarning } from '@/lib/haptics';
import { GLOW } from '@/lib/theme';
import {
  CATEGORIES,
  isPresetCategory,
  type TransactionInput,
  type TransactionType,
} from '@/lib/types';

export interface TransactionFormValues {
  type: TransactionType;
  amount: string;
  description: string;
  category: string | null;
}

interface TransactionFormProps {
  initialValues?: TransactionFormValues;
  submitLabel: string;
  onSubmit: (input: TransactionInput) => Promise<{ error: string | null }>;
  onSuccess?: () => void;
  onCancel?: () => void;
  cancelLabel?: string;
}

function parseAmount(raw: string): number {
  return Number.parseFloat(raw.replace(',', '.').trim());
}

export function TransactionForm({
  initialValues,
  submitLabel,
  onSubmit,
  onSuccess,
  onCancel,
  cancelLabel = 'Cancelar',
}: TransactionFormProps) {
  const { colors } = useTheme();
  const [type, setType] = useState<TransactionType>(initialValues?.type ?? 'expense');
  const [amount, setAmount] = useState(initialValues?.amount ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [category, setCategory] = useState<string | null>(
    initialValues?.category && !isPresetCategory(initialValues.category) ? null : (initialValues?.category ?? null)
  );
  const [customOpen, setCustomOpen] = useState(
    !!initialValues?.category && !isPresetCategory(initialValues.category)
  );
  const [customName, setCustomName] = useState(
    initialValues?.category && !isPresetCategory(initialValues.category)
      ? initialValues.category
      : ''
  );
  const [saving, setSaving] = useState(false);

  const customSelected = customName.trim().length > 0;
  const effectiveCategory = customOpen && customSelected ? customName.trim() : category;

  const reset = () => {
    setType('expense');
    setAmount('');
    setDescription('');
    setCategory(null);
    setCustomOpen(false);
    setCustomName('');
  };

  async function handleSave() {
    const amountRaw = amount.trim();
    if (amountRaw === '') {
      hapticWarning();
      Alert.alert('Falta el importe', 'Escribe cuánto importa el movimiento en el campo "Importe (EUR)".');
      return;
    }
    const amountValue = parseAmount(amountRaw);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      hapticWarning();
      Alert.alert('Importe no válido', 'Escribe un número mayor que cero, por ejemplo 12,50.');
      return;
    }

    if (customOpen && !customSelected) {
      hapticWarning();
      Alert.alert('Categoría vacía', 'Si eliges "Nueva categoría", escribe su nombre o desmárcala.');
      return;
    }

    setSaving(true);
    const { error } = await onSubmit({
      amount: amountValue,
      type,
      description: description.trim() || null,
      category: effectiveCategory,
    });
    setSaving(false);

    if (error) {
      hapticWarning();
      Alert.alert('Error', error);
      return;
    }

    if (!initialValues) {
      reset();
    }
    onSuccess?.();
  }

  return (
    <View style={styles.form}>
      <View style={[styles.typeSelector, { backgroundColor: colors.cardAlt }]}>
        <PressScale
          accessibilityRole="button"
          accessibilityState={{ selected: type === 'expense' }}
          style={[styles.typeButton, type === 'expense' && { backgroundColor: colors.expense }]}
          onPress={() => setType('expense')}>
          <Text
            style={[styles.typeText, { color: type === 'expense' ? '#ffffff' : colors.textMuted }]}>
            Gasto
          </Text>
        </PressScale>
        <PressScale
          accessibilityRole="button"
          accessibilityState={{ selected: type === 'income' }}
          style={[styles.typeButton, type === 'income' && { backgroundColor: colors.income }]}
          onPress={() => setType('income')}>
          <Text
            style={[styles.typeText, { color: type === 'income' ? '#ffffff' : colors.textMuted }]}>
            Ingreso
          </Text>
        </PressScale>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textMuted }]}>Importe (EUR)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
          value={amount}
          onChangeText={setAmount}
          placeholder="0,00"
          placeholderTextColor={colors.textFaint}
          keyboardType="decimal-pad"
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textMuted }]}>Descripción (opcional)</Text>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
          ]}
          value={description}
          onChangeText={setDescription}
          placeholder="Ej: Supermercado"
          placeholderTextColor={colors.textFaint}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.textMuted }]}>Categoría (opcional)</Text>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => {
            const selected = !customSelected && category === c;
            return (
              <PressScale
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.text : colors.card,
                    borderColor: selected ? colors.text : colors.border,
                  },
                ]}
                onPress={() => {
                  setCategory(selected ? null : c);
                  setCustomOpen(false);
                }}>
                <Text
                  style={[styles.chipText, { color: selected ? colors.background : colors.text }]}>
                  {c}
                </Text>
              </PressScale>
            );
          })}

          <PressScale
            accessibilityRole="button"
            accessibilityState={{ selected: customSelected }}
            style={[
              styles.chip,
              styles.customChip,
              {
                backgroundColor: customSelected ? colors.text : colors.card,
                borderColor: customSelected ? colors.text : colors.border,
              },
            ]}
            onPress={() => {
              setCustomOpen((open) => !open);
              setCategory(null);
            }}>
            <Text
              style={[styles.chipText, { color: customSelected ? colors.background : colors.textMuted }]}>
              {customSelected ? customName : '＋ Nueva categoría'}
            </Text>
          </PressScale>
        </View>

        {customOpen ? (
          <TextInput
            style={[
              styles.input,
              { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
            ]}
            value={customName}
            onChangeText={setCustomName}
            placeholder="Ej: Mascotas, Vicios, Ropa…"
            placeholderTextColor={colors.textFaint}
            maxLength={24}
            autoCapitalize="sentences"
          />
        ) : null}

        {customOpen && customSelected ? (
          <Text style={[styles.customHint, { color: colors.textFaint }]}>
            Se guardará como categoría propia y podrás filtrarla en Inicio.
          </Text>
        ) : null}
      </View>

      <PressScale
        accessibilityRole="button"
        accessibilityState={{ disabled: saving }}
        style={[
          styles.saveButton,
          { backgroundColor: colors.primary, boxShadow: GLOW.button },
        ]}
        onPress={() => void handleSave()}
        disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.saveButtonText}>{submitLabel}</Text>
        )}
      </PressScale>

      {onCancel ? (
        <PressScale
          accessibilityRole="button"
          style={[styles.cancelButton, { borderColor: colors.border }]}
          onPress={onCancel}>
          <Text style={[styles.cancelText, { color: colors.textMuted }]}>{cancelLabel}</Text>
        </PressScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 11,
    alignItems: 'center',
  },
  typeText: {
    fontSize: 15,
    fontWeight: '700',
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  customChip: {
    borderStyle: 'dashed',
  },
  customHint: {
    fontSize: 12,
    fontWeight: '500',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
