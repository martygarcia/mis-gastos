import { Stack } from 'expo-router';

import { TransactionsProvider } from '@/context/transactions-context';

export default function AppLayout() {
  return (
    <TransactionsProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="edit"
          options={{ presentation: 'modal', headerShown: true, title: 'Editar movimiento' }}
        />
      </Stack>
    </TransactionsProvider>
  );
}
