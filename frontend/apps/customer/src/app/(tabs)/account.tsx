import { Ionicons } from '@expo/vector-icons';
import { spacing } from '@lahm/tokens';
import { LahmEmptyState, LahmText, useLahmTheme } from '@lahm/ui';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AccountTabPlaceholderRoute() {
  const { colors } = useLahmTheme();

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: colors.outlineVariant },
        ]}
      >
        <LahmText variant="headlineLg" color="onSurface" accessibilityRole="header">
          Account
        </LahmText>
      </View>

      <View style={styles.content}>
        <LahmEmptyState
          title="Account screen not implemented yet"
          description="Profile details, saved addresses, support, and app settings will appear here once built."
          icon={<Ionicons name="person-outline" size={28} color={colors.secondaryText} />}
          actionLabel="Back to Home"
          onActionPress={() => router.replace('/')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterCard,
    borderBottomWidth: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
  },
});
