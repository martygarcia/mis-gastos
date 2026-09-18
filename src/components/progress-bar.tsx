import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';

interface ProgressBarProps {
  percent: number;
  color: string;
}

export function ProgressBar({ percent, color }: ProgressBarProps) {
  const { colors } = useTheme();
  const value = useSharedValue(0);

  useEffect(() => {
    value.value = withTiming(Math.min(Math.max(percent, 0), 1), { duration: 600 });
  }, [percent, value]);

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${value.value * 100}%`,
  }));

  return (
    <View style={[styles.track, { backgroundColor: colors.cardAlt }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, animatedStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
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
