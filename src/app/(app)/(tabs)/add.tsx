import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SuccessOverlay } from '@/components/success-overlay';
import { TransactionForm } from '@/components/transaction-form';
import { useTheme } from '@/context/theme-context';
import { useTransactions } from '@/context/transactions-context';
import { hapticSuccess } from '@/lib/haptics';

export default function AddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { addTransaction } = useTransactions();
  const [success, setSuccess] = useState(false);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 12, paddingBottom: 40 },
          ]}>
          <Text style={[styles.title, { color: colors.text }]}>Nuevo movimiento</Text>
          <TransactionForm
            submitLabel="Guardar"
            onSubmit={addTransaction}
            onSuccess={() => {
              hapticSuccess();
              setSuccess(true);
            }}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <SuccessOverlay
        visible={success}
onDone={() => {
            setSuccess(false);
            router.replace('/' as Href);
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
    paddingHorizontal: 16,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
  },
});
