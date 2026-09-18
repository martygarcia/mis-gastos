import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';
import { formatEuros } from '@/lib/format';
import { categoryColor } from '@/lib/types';

export interface CategoryTotal {
  category: string;
  total: number;
}

interface CategoryBarsProps {
  data: CategoryTotal[];
}

function Bar({ percent, color }: { percent: number; color: string }) {
  const { colors } = useTheme();
  const width = useSharedValue(0);

  useEffect(() => {
    width.value = withTiming(percent, { duration: 600 });
  }, [percent, width]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${Math.max(width.value * 100, 2)}%`,
  }));

  return (
    <View style={[styles.track, { backgroundColor: colors.cardAlt }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, animatedStyle]} />
    </View>
  );
}

export function CategoryBars({ data }: CategoryBarsProps) {
  const { colors } = useTheme();

  if (data.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: colors.card }]}>
        <Text style={[styles.emptyText, { color: colors.textMuted }]}>
          No hay gastos en este mes.
        </Text>
      </View>
    );
  }

  const max = Math.max(...data.map((item) => item.total), 1);

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      {data.map((item) => (
        <View key={item.category} style={styles.row}>
          <View style={styles.header}>
            <View style={styles.labelRow}>
              <View style={[styles.dot, { backgroundColor: categoryColor(item.category) }]} />
              <Text style={[styles.label, { color: colors.text }]}>{item.category}</Text>
            </View>
            <Text style={[styles.amount, { color: colors.textMuted }]}>
              {formatEuros(item.total)}
            </Text>
          </View>
          <Bar percent={item.total / max} color={categoryColor(item.category)} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 18,
    padding: 16,
    gap: 14,
  },
  empty: {
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
  },
  row: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 6,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 6,
  },
});
