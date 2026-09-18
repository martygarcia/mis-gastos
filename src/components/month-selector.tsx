import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressScale } from '@/components/press-scale';
import { useTheme } from '@/context/theme-context';
import {
  isFutureMonth,
  isSameMonth,
  monthKeyString,
  monthLabel,
  monthsOfYear,
  shiftMonth,
  shortMonthLabel,
  type MonthKey,
} from '@/lib/month';

interface MonthSelectorProps {
  value: MonthKey;
  onChange: (key: MonthKey) => void;
}

export function MonthSelector({ value, onChange }: MonthSelectorProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.card }]}>
      <View style={styles.row}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Mes anterior"
          onPress={() => onChange(shiftMonth(value, -1))}
          style={[styles.arrow, { backgroundColor: colors.cardAlt }]}>
          <Text style={[styles.arrowText, { color: colors.primary }]}>‹</Text>
        </PressScale>

        <Text selectable style={[styles.label, { color: colors.text }]}>
          {monthLabel(value)}
        </Text>

        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Mes siguiente"
          onPress={() => onChange(shiftMonth(value, 1))}
          style={[styles.arrow, { backgroundColor: colors.cardAlt }]}>
          <Text style={[styles.arrowText, { color: colors.primary }]}>›</Text>
        </PressScale>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}>
        {monthsOfYear(value.year).map((month) => {
          const active = isSameMonth(month, value);
          const future = isFutureMonth(month);
          return (
            <PressScale
              key={monthKeyString(month)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(month)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.primary : colors.cardAlt,
                  borderColor: active ? colors.primary : colors.border,
                  opacity: future ? 0.45 : 1,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? colors.primaryText : colors.textMuted },
                ]}>
                {shortMonthLabel(month.month)}
              </Text>
            </PressScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    paddingVertical: 12,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 26,
    fontWeight: '800',
    lineHeight: 28,
  },
  label: {
    fontSize: 18,
    fontWeight: '800',
  },
  chips: {
    paddingHorizontal: 12,
    gap: 8,
  },
  chip: {
    minWidth: 52,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
