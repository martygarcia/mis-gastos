import { useEffect, useState } from 'react';
import { Text, type TextProps } from 'react-native';
import {
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedNumberProps extends TextProps {
  value: number;
  format?: (value: number) => string;
  duration?: number;
}

export function AnimatedNumber({
  value,
  format = (v) => String(Math.round(v)),
  duration = 650,
  ...rest
}: AnimatedNumberProps) {
  const animated = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    animated.value = withTiming(value, { duration });
  }, [value, duration, animated]);

  useAnimatedReaction(
    () => animated.value,
    (current, previous) => {
      if (current !== previous) {
        runOnJS(setDisplay)(current);
      }
    }
  );

  return <Text {...rest}>{format(display)}</Text>;
}
