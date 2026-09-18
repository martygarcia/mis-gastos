import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';

import { currentMonthKey, isInMonth, yearRange, type MonthKey } from '@/lib/month';
import { supabase } from '@/lib/supabase';
import type { Profile, Transaction, TransactionInput } from '@/lib/types';

interface SupabaseLikeError {
  message: string;
  code?: string;
  details?: string;
  hint?: string;
}

function formatError(error: SupabaseLikeError): string {
  const message = error.message ?? '';
  const details = error.details ?? '';
  if (
    error.code === 'PGRST204' ||
    /column .* does not exist/i.test(message) ||
    /column .* of relation .* does not exist/.test(details)
  ) {
    return 'La base de datos no está actualizada. Ejecuta en Supabase el fichero supabase/schema.sql y vuelve a intentarlo.';
  }
  const extra = [error.code, error.details, error.hint].filter(Boolean).join(' · ');
  return extra ? `${message} (${extra})` : message;
}

interface TransactionsContextValue {
  selectedMonth: MonthKey;
  setSelectedMonth: (key: MonthKey) => void;
  transactions: Transaction[];
  monthTransactions: Transaction[];
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<{ error: string | null }>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<{ error: string | null }>;
  deleteTransaction: (id: string) => Promise<{ error: string | null }>;
  updateProfile: (patch: {
    initial_balance?: number;
    monthly_budget?: number | null;
    category_budgets?: Record<string, number> | null;
  }) => Promise<{ error: string | null }>;
}

const TransactionsContext = createContext<TransactionsContextValue | null>(null);

export function TransactionsProvider({ children }: PropsWithChildren) {
  const [selectedMonth, setSelectedMonth] = useState<MonthKey>(() => currentMonthKey());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedYear = selectedMonth.year;

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setTransactions([]);
      setProfile(null);
      setError(null);
      setLoading(false);
      return;
    }

    const { start, end } = yearRange(selectedYear);
    const [txResult, profileResult] = await Promise.all([
      supabase
        .from('transactions')
        .select('*')
        .gte('created_at', start)
        .lt('created_at', end)
        .order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('id', userData.user.id).maybeSingle(),
    ]);

    if (txResult.error) {
      setError(formatError(txResult.error));
    } else {
      setTransactions((txResult.data ?? []) as Transaction[]);
      setError(null);
    }

    if (!profileResult.error) {
      setProfile(profileResult.data as Profile | null);
    }

    setLoading(false);
  }, [selectedYear]);

  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    void loadRef.current();
  }, [load]);

  useEffect(() => {
    let channel: RealtimeChannel | undefined;
    let active = true;

    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user || !active) return;

      channel = supabase
        .channel('transactions-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${userData.user.id}`,
          },
          () => {
            void loadRef.current();
          }
        )
        .subscribe();
    })();

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  const addTransaction = useCallback(async (input: TransactionInput) => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return { error: 'Sesión no válida. Vuelve a iniciar sesión.' };

    const { error: insertError } = await supabase.from('transactions').insert({
      user_id: userData.user.id,
      amount: input.amount,
      type: input.type,
      description: input.description,
      category: input.category,
    });

    if (insertError) return { error: formatError(insertError) };
    await loadRef.current();
    return { error: null };
  }, []);

  const updateTransaction = useCallback(async (id: string, input: TransactionInput) => {
    const { error: updateError } = await supabase
      .from('transactions')
      .update({
        amount: input.amount,
        type: input.type,
        description: input.description,
        category: input.category,
      })
      .eq('id', id);

    if (updateError) return { error: formatError(updateError) };
    await loadRef.current();
    return { error: null };
  }, []);

  const deleteTransaction = useCallback(async (id: string) => {
    const { error: deleteError } = await supabase.from('transactions').delete().eq('id', id);
    if (deleteError) return { error: formatError(deleteError) };
    await loadRef.current();
    return { error: null };
  }, []);

  const updateProfile = useCallback(
    async (patch: {
      initial_balance?: number;
      monthly_budget?: number | null;
      category_budgets?: Record<string, number> | null;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return { error: 'Sesión no válida. Vuelve a iniciar sesión.' };

      const { error: upsertError } = await supabase.from('profiles').upsert(
        { id: userData.user.id, ...patch, updated_at: new Date().toISOString() },
        { onConflict: 'id' }
      );

      if (upsertError) return { error: formatError(upsertError) };
      await loadRef.current();
      return { error: null };
    },
    []
  );

  const monthTransactions = useMemo(
    () => transactions.filter((t) => isInMonth(t.created_at, selectedMonth)),
    [transactions, selectedMonth]
  );

  const value = useMemo<TransactionsContextValue>(
    () => ({
      selectedMonth,
      setSelectedMonth,
      transactions,
      monthTransactions,
      profile,
      loading,
      error,
      refresh: load,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      updateProfile,
    }),
    [
      selectedMonth,
      transactions,
      monthTransactions,
      profile,
      loading,
      error,
      load,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      updateProfile,
    ]
  );

  return <TransactionsContext value={value}>{children}</TransactionsContext>;
}

export function useTransactions(): TransactionsContextValue {
  const value = use(TransactionsContext);
  if (!value) {
    throw new Error('useTransactions debe usarse dentro de <TransactionsProvider />');
  }
  return value;
}
