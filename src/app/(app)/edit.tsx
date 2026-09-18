import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressScale } from '@/components/press-scale';
import { SuccessOverlay } from '@/components/success-overlay';
import { TransactionForm } from '@/components/transaction-form';
import { useTheme } from '@/context/theme-context';
import { useTransactions } from '@/context/transactions-context';
import { hapticImpact, hapticSuccess } from '@/lib/haptics';

export default function EditScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { transactions, updateTransaction, deleteTransaction } = useTransactions();
  const [success, setSuccess] = useState(false);

  const transaction = useMemo(
    () => transactions.find((item) => item.id === id),
    [transactions, id]
  );

  if (!transaction) {
    return (
      <View
        style={[
          styles.notFound,
          { backgroundColor: colors.background },
        ]}>
        <Text style={[styles.notFoundTitle, { color: colors.text }]}>
          Movimiento no encontrado
        </Text>
        <Text style={[styles.notFoundText, { color: colors.textMuted }]}>
          Puede que se haya borrado o que no pertenezca al año seleccionado.
        </Text>
        <PressScale
          accessibilityRole="button"
          style={[styles.backButton, { backgroundColor: colors.primary }]}
          onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Volver</Text>
        </PressScale>
      </View>
    );
  }

  const initialValues = {
    type: transaction.type,
    amount: String(transaction.amount).replace('.', ','),
    description: transaction.description ?? '',
    category: transaction.category,
  };

  const confirmDelete = () => {
    Alert.alert('Borrar movimiento', '¿Seguro que quieres borrarlo?', [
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
            router.back();
          });
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <TransactionForm
          initialValues={initialValues}
          submitLabel="Guardar cambios"
          onSubmit={(input) => updateTransaction(transaction.id, input)}
          onSuccess={() => {
            hapticSuccess();
            setSuccess(true);
          }}
          onCancel={() => router.back()}
        />

        <PressScale
          accessibilityRole="button"
          style={[styles.deleteButton, { borderColor: colors.expense }]}
          onPress={confirmDelete}>
          <Text style={[styles.deleteText, { color: colors.expense }]}>Borrar movimiento</Text>
        </PressScale>
      </ScrollView>

      <SuccessOverlay
        visible={success}
        message="¡Actualizado!"
        onDone={() => {
          setSuccess(false);
          router.back();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  deleteButton: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '700',
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  notFoundText: {
    fontSize: 14,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 8,
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
