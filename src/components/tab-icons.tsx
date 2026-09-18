import Svg, { Circle, Line, Path } from 'react-native-svg';

export type TabIconName = 'home' | 'add' | 'metrics' | 'limits' | 'settings';

type TabIconProps = {
  name: TabIconName;
  color: string;
  size?: number;
};

const stroke = { strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;

export function TabIcon({ name, color, size = 22 }: TabIconProps) {
  const strokeProps = { ...stroke, stroke: color, strokeWidth: 1.8 };

  switch (name) {
    case 'home':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Path d="M3 10.5 12 3l9 7.5" {...strokeProps} />
          <Path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" {...strokeProps} />
          <Path d="M9.5 21v-6h5v6" {...strokeProps} />
        </Svg>
      );
    case 'add':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="9.25" {...strokeProps} />
          <Line x1="8" y1="12" x2="16" y2="12" {...strokeProps} />
          <Line x1="12" y1="8" x2="12" y2="16" {...strokeProps} />
        </Svg>
      );
    case 'metrics':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Line x1="4" y1="21" x2="4" y2="13" {...strokeProps} />
          <Line x1="12" y1="21" x2="12" y2="5" {...strokeProps} />
          <Line x1="20" y1="21" x2="20" y2="9" {...strokeProps} />
        </Svg>
      );
    case 'limits':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="9.25" {...strokeProps} />
          <Circle cx="12" cy="12" r="5.5" {...strokeProps} />
          <Circle cx="12" cy="12" r="1.6" fill={color} stroke="none" />
        </Svg>
      );
    case 'settings':
      return (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="12" r="9" {...strokeProps} />
          <Circle cx="12" cy="12" r="3.5" {...strokeProps} />
          <Path
            d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
            {...strokeProps}
          />
        </Svg>
      );
  }
}