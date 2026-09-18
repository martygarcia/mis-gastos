import type { ReactNode } from 'react';
import {
  RefreshControl,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useTheme } from '@/context/theme-context';

interface ScreenProps {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export function Screen({ children, contentContainerStyle, refreshing, onRefresh }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <Animated.ScrollView
      entering={FadeInDown.duration(280).springify().damping(18)}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: colors.background }}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        ) : undefined
      }
      contentContainerStyle={[
        {
          paddingTop: insets.top + 12,
          paddingBottom: 32,
          paddingHorizontal: 16,
          gap: 12,
        },
        contentContainerStyle,
      ]}>
      {children}
    </Animated.ScrollView>
  );
}
