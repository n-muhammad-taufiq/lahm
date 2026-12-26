import { radii, type LahmRadiusKey } from '@lahm/tokens';
import { View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { useLahmTheme } from '../theme';

export type LahmSkeletonProps = {
  width?: DimensionValue;
  height: number;
  radius?: LahmRadiusKey;
  tone?: 'low' | 'default';
  style?: StyleProp<ViewStyle>;
};

export function LahmSkeleton({
  width = '100%',
  height,
  radius = 'default',
  tone = 'default',
  style,
}: LahmSkeletonProps) {
  const { colors } = useLahmTheme();

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width,
          height,
          borderRadius: radii[radius],
          backgroundColor: tone === 'low' ? colors.surfaceContainerLow : colors.surfaceContainer,
        },
        style,
      ]}
    />
  );
}
