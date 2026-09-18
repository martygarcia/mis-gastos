import { Platform } from 'react-native';

import type { Transaction } from '@/lib/types';

function escapeCell(value: string): string {
  if (value.includes(';') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildCsv(transactions: Transaction[]): string {
  const header = ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Importe (EUR)'];
  const rows = transactions.map((t) => [
    new Date(t.created_at).toLocaleDateString('es-ES'),
    t.type === 'income' ? 'Ingreso' : 'Gasto',
    t.category ?? '',
    t.description ?? '',
    String(t.amount).replace('.', ','),
  ]);
  return [header, ...rows].map((row) => row.map(escapeCell).join(';')).join('\n');
}

export async function shareCsv(filename: string, csv: string): Promise<void> {
  const content = `\uFEFF${csv}`;

  if (Platform.OS === 'web') {
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return;
  }

  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');

  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(content);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Exportar movimientos',
      UTI: 'public.comma-separated-values-text',
    });
  }
}
