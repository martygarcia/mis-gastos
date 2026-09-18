import { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';

interface SuccessOverlayProps {
  visible: boolean;
  message?: string;
  onDone?: () => void;
}

export function SuccessOverlay({ visible, message = '¡Guardado!', onDone }: SuccessOverlayProps) {
  const { colors } = useTheme();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    scale.value = 0;
    opacity.value = 0;
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
    opacity.value = withTiming(1, { duration: 180 });
    const timer = setTimeout(() => onDone?.(), 950);
    return () => clearTimeout(timer);
  }, [visible, scale, opacity, onDone]);

  const circleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      <Animated.View style={[styles.circle, { backgroundColor: colors.income }, circleStyle]}>
        <Text style={styles.check}>✓</Text>
      </Animated.View>
      <Text style={[styles.message, { color: colors.text }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    zIndex: 50,
    backgroundColor: 'rgba(0, 0, 0, 0.35)',
  },
  circle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  check: {
    color: '#ffffff',
    fontSize: 52,
    fontWeight: '800',
    lineHeight: 58,
  },
  message: {
    fontSize: 18,
    fontWeight: '700',
  },
});
