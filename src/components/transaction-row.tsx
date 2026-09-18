import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';
import { formatDate, formatEuros } from '@/lib/format';
import { categoryColor, type Transaction } from '@/lib/types';

interface TransactionRowProps {
  transaction: Transaction;
  onPress: () => void;
  onRequestDelete: () => void;
}

export function TransactionRow({
  transaction,
  onPress,
  onRequestDelete,
}: TransactionRowProps) {
  const { colors } = useTheme();
  const translateX = useSharedValue(0);

  const gesture = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-12, 12])
    .onUpdate((event) => {
      translateX.value = Math.max(-96, Math.min(0, event.translationX));
    })
    .onEnd(() => {
      if (translateX.value < -64) {
        runOnJS(onRequestDelete)();
      }
      translateX.value = withSpring(0, { damping: 20, stiffness: 300 });
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const isIncome = transaction.type === 'income';
  const title = transaction.description || transaction.category || 'Sin descripción';

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.expense }]}>
      <View style={styles.deleteHint}>
        <Text style={styles.deleteText}>Borrar</Text>
      </View>

      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ backgroundColor: colors.card }, animatedStyle]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${isIncome ? 'ingreso' : 'gasto'} de ${formatEuros(Number(transaction.amount))}. Desliza para borrar`}
            onPress={onPress}
            style={styles.row}>
            <View style={[styles.badge, { backgroundColor: colors.cardAlt }]}>
              <Text
                style={[styles.badgeText, { color: isIncome ? colors.income : colors.expense }]}>
                {isIncome ? '+' : '-'}
              </Text>
            </View>

            <View style={styles.info}>
              <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
                {title}
              </Text>
              <View style={styles.subRow}>
                <View
                  style={[styles.dot, { backgroundColor: categoryColor(transaction.category) }]}
                />
                <Text style={[styles.sub, { color: colors.textFaint }]}>
                  {transaction.category ?? 'Movimiento'} · {formatDate(transaction.created_at)}
                </Text>
              </View>
            </View>

            <Text
              style={[styles.amount, { color: isIncome ? colors.income : colors.expense }]}>
              {isIncome ? '+' : '-'}
              {formatEuros(Number(transaction.amount))}
            </Text>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  deleteHint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 24,
  },
  deleteText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 20,
    fontWeight: '800',
  },
  info: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sub: {
    fontSize: 12,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
