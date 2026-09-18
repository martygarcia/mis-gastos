import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';
import { shortMonthLabel } from '@/lib/month';

const CHART_HEIGHT = 132;

export interface MonthDatum {
  month: number;
  expense: number;
  income: number;
}

interface YearChartProps {
  data: MonthDatum[];
  selectedMonth: number;
  onSelect?: (month: number) => void;
}

function Column({
  datum,
  max,
  active,
  onPress,
}: {
  datum: MonthDatum;
  max: number;
  active: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const height = useSharedValue(0);

  useEffect(() => {
    const target = max > 0 ? (datum.expense / max) * CHART_HEIGHT : 0;
    height.value = withSpring(target, { damping: 16, stiffness: 140 });
  }, [datum.expense, max, height]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: Math.max(height.value, datum.expense > 0 ? 4 : 2),
  }));

  const label = shortMonthLabel(datum.month);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${datum.expense.toFixed(2)} euros`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.column, active && { backgroundColor: colors.cardAlt }]}>
      <View style={styles.barArea}>
        <Animated.View
          style={[
            styles.bar,
            { backgroundColor: active ? colors.primary : colors.expense },
            animatedStyle,
          ]}
        />
      </View>
      <Text
        style={[
          styles.columnLabel,
          { color: active ? colors.text : colors.textFaint, fontWeight: active ? '800' : '600' },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function YearChart({ data, selectedMonth, onSelect }: YearChartProps) {
  const max = Math.max(...data.map((item) => item.expense), 1);

  return (
    <View style={styles.container}>
      {data.map((datum) => (
        <Column
          key={datum.month}
          datum={datum}
          max={max}
          active={datum.month === selectedMonth}
          onPress={onSelect ? () => onSelect(datum.month) : undefined}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingVertical: 6,
  },
  barArea: {
    height: CHART_HEIGHT,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    width: 12,
    borderRadius: 6,
  },
  columnLabel: {
    fontSize: 10,
  },
});
