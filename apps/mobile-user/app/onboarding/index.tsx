import { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  StyleSheet,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Screen, GlassSurface, Text, Button, TOKENS } from '@zeny/mobile-ui';

const { width } = Dimensions.get('window');

const ONBOARDING_COMPLETED_KEY = 'onboarding_completed';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface OnboardingSlide {
  id: string;
  icon: IoniconName;
  titleKey: string;
  descriptionKey: string;
}

const slides: OnboardingSlide[] = [
  {
    id: '1',
    icon: 'compass-outline',
    titleKey: 'onboarding.screen1Title',
    descriptionKey: 'onboarding.screen1Description',
  },
  {
    id: '2',
    icon: 'shield-checkmark-outline',
    titleKey: 'onboarding.screen2Title',
    descriptionKey: 'onboarding.screen2Description',
  },
  {
    id: '3',
    icon: 'cloud-offline-outline',
    titleKey: 'onboarding.screen3Title',
    descriptionKey: 'onboarding.screen3Description',
  },
  {
    id: '4',
    icon: 'share-social-outline',
    titleKey: 'onboarding.screen4Title',
    descriptionKey: 'onboarding.screen4Description',
  },
];

export default function OnboardingScreen() {
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<InstanceType<typeof FlatList>>(null);

  const isLastSlide = currentIndex === slides.length - 1;

  const completeOnboarding = useCallback(async () => {
    await SecureStore.setItemAsync(ONBOARDING_COMPLETED_KEY, 'true');
    router.replace('/auth/login');
  }, []);

  const handleNext = useCallback(() => {
    if (isLastSlide) {
      completeOnboarding();
    } else {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    }
  }, [currentIndex, isLastSlide, completeOnboarding]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const renderSlide = ({ item }: { item: OnboardingSlide }) => (
    <View style={styles.slide}>
      <GlassSurface style={styles.glassContainer}>
        <View style={styles.iconContainer}>
          <Ionicons name={item.icon} size={64} color={TOKENS.colors.magenta} />
        </View>
        <Text variant="xl" weight="bold" style={styles.title}>
          {t(item.titleKey)}
        </Text>
        <Text variant="sm" color="textSecondary" style={styles.description}>
          {t(item.descriptionKey)}
        </Text>
      </GlassSurface>
    </View>
  );

  return (
    <Screen style={styles.container}>
      {/* Skip button */}
      {!isLastSlide && (
        <Button
          variant="glass"
          onPress={completeOnboarding}
          style={styles.skipButton}
          textStyle={styles.skipText}
        >
          {t('onboarding.skip')}
        </Button>
      )}

      {/* Slides */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item: OnboardingSlide) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        bounces={false}
        style={styles.list}
      />

      {/* Bottom section: dots + button */}
      <View style={styles.footer}>
        {/* Pagination dots */}
        <View style={styles.pagination}>
          {slides.map((slide, index) => (
            <View
              key={slide.id}
              style={[styles.dot, index === currentIndex && styles.dotActive]}
            />
          ))}
        </View>

        {/* Next / Done button */}
        <Button
          variant="neon"
          onPress={handleNext}
          style={styles.nextButton}
        >
          {isLastSlide ? t('onboarding.done') : t('onboarding.next')}
        </Button>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 0,
    backgroundColor: TOKENS.colors.background,
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 10,
    height: 36,
    paddingHorizontal: 16,
  },
  skipText: {
    color: TOKENS.colors.textSecondary,
    fontSize: 14,
  },
  list: {
    flex: 1,
  },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  glassContainer: {
    width: '100%',
    padding: 32,
    alignItems: 'center',
    borderRadius: TOKENS.radii.xl,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(192, 38, 211, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(192, 38, 211, 0.25)',
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
    color: TOKENS.colors.white,
  },
  description: {
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    alignItems: 'center',
    gap: 24,
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  dotActive: {
    backgroundColor: TOKENS.colors.violet,
    width: 24,
  },
  nextButton: {
    width: '100%',
  },
});

export { ONBOARDING_COMPLETED_KEY };

