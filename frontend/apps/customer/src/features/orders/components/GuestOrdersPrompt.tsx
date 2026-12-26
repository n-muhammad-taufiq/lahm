import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';

export type GuestOrdersPromptProps = {
  onSignInPress: () => void;
};

export function GuestOrdersPrompt({ onSignInPress }: GuestOrdersPromptProps) {
  const { colors } = useLahmTheme();

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.surfaceContainer },
          ]}
        >
          <Ionicons
            name="receipt-outline"
            size={28}
            color={colors.onSurfaceVariant}
          />
        </View>

        <View style={styles.copyBlock}>
          <LahmText
            variant="headlineSm"
            color="onSurface"
            style={styles.centeredText}
          >
            Sign in to view your orders
          </LahmText>
          <LahmText
            variant="bodyMd"
            color="onSurfaceVariant"
            style={styles.centeredText}
          >
            Verify your mobile number to view ongoing deliveries and past order receipts.
          </LahmText>
        </View>

        <LahmButton
          variant="primary"
          label="Sign in to view orders"
          onPress={onSignInPress}
          fullWidth
          style={styles.cta}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterLg,
  },
  card: {
    borderRadius: radii.md,
    padding: spacing.gutterLg,
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBlock: {
    gap: spacing.gutterXs,
    maxWidth: 300,
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  cta: {
    marginTop: spacing.gutterXs,
  },
});
