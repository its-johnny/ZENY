import { StyleSheet, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Text, TOKENS } from '@zeny/mobile-ui';
import zenyLogo from '@/assets/images/zeny-logo.png';

interface BrandLogoProps {
  size?: number;
  style?: ViewStyle;
}

export function BrandLogo({ size = 64, style }: BrandLogoProps) {
  return (
    <View style={[styles.wrap, { width: size, height: size }, style]}>
      <Image
        source={zenyLogo}
        style={{ width: size * 0.7, height: size * 0.7 }}
        contentFit="contain"
        accessibilityLabel="ZENY"
      />
    </View>
  );
}

export function BrandTitle() {
  return (
    <Text variant="xxl" weight="bold">
      ZENY Demo
    </Text>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TOKENS.radii.lg,
    borderWidth: 1,
    borderColor: TOKENS.colors.borderActive,
    backgroundColor: TOKENS.colors.cardBackgroundOpaque,
  },
});
