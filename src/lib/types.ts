export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  type: TransactionType;
  description: string | null;
  category: string | null;
  created_at: string;
}

export interface TransactionInput {
  amount: number;
  type: TransactionType;
  description: string | null;
  category: string | null;
}

export interface Profile {
  id: string;
  initial_balance: number;
  monthly_budget: number | null;
  category_budgets: Record<string, number> | null;
  created_at: string;
  updated_at: string;
}

export const CATEGORIES = [
  'Nómina',
  'Comida',
  'Transporte',
  'Casa',
  'Ocio',
  'Salud',
  'Otros',
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Nómina: '#16A34A',
  Comida: '#F97316',
  Transporte: '#0EA5E9',
  Casa: '#8B5CF6',
  Ocio: '#EC4899',
  Salud: '#EF4444',
  Otros: '#64748B',
};

const CUSTOM_CATEGORY_COLORS = [
  '#14B8A6',
  '#A855F7',
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#F43F5E',
  '#84CC16',
  '#D946EF',
  '#06B6D4',
  '#EA580C',
];

export function categoryColor(category: string | null): string {
  if (!category) return CATEGORY_COLORS.Otros;
  if (CATEGORY_COLORS[category]) return CATEGORY_COLORS[category];
  let hash = 0;
  for (let i = 0; i < category.length; i += 1) {
    hash = (hash * 31 + category.charCodeAt(i)) >>> 0;
  }
  return CUSTOM_CATEGORY_COLORS[hash % CUSTOM_CATEGORY_COLORS.length];
}

export function isPresetCategory(name: string | null | undefined): boolean {
  if (!name) return false;
  return (CATEGORIES as readonly string[]).includes(name);
}
