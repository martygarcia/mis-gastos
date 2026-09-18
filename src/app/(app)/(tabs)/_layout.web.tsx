import {
  TabList,
  TabSlot,
  TabTrigger,
  Tabs,
  type TabListProps,
  type TabTriggerSlotProps,
} from 'expo-router/ui';
import type { Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/context/theme-context';
import { TabIcon, type TabIconName } from '@/components/tab-icons';

const TABS: { name: string; href: Href; label: string; icon: TabIconName }[] = [
  { name: 'index', href: '/' as Href, label: 'Inicio', icon: 'home' },
  { name: 'add', href: '/add', label: 'Añadir', icon: 'add' },
  { name: 'metrics', href: '/metrics', label: 'Métricas', icon: 'metrics' },
  { name: 'limits', href: '/limits', label: 'Límites', icon: 'limits' },
  { name: 'settings', href: '/settings', label: 'Ajustes', icon: 'settings' },
];

function TabBar({ children, style, ...rest }: TabListProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      {...rest}
      style={[
        styles.tabBar,
        { backgroundColor: colors.tabBar, borderTopColor: colors.border, paddingBottom: insets.bottom + 8 },
        style as StyleProp<ViewStyle>,
      ]}>
      {children}
    </View>
  );
}

type TabButtonProps = TabTriggerSlotProps & { icon: TabIconName; label: string };

function TabButton({ children: _children, icon, label, isFocused, ...props }: TabButtonProps) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      {...props}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[styles.tabButton, (hovered || isFocused) && { backgroundColor: colors.cardAlt }]}>
      <TabIcon
        name={icon}
        color={isFocused ? colors.primary : colors.textFaint}
        size={22}
      />
      <Text style={[styles.tabLabel, { color: isFocused ? colors.primary : colors.textMuted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        <TabBar>
          {TABS.map((tab) => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton icon={tab.icon} label={tab.label} />
            </TabTrigger>
          ))}
        </TabBar>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 10,
    gap: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderRadius: 12,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});