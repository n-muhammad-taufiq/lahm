import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmErrorState,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConfirmResolutionCard } from '../components/ConfirmResolutionCard';
import { IssueDetailHeader } from '../components/IssueDetailHeader';
import { SubmittedIssueCard } from '../components/SubmittedIssueCard';
import { SupportContactCard } from '../components/SupportContactCard';
import { TicketMessageThread } from '../components/TicketMessageThread';
import { useIssueDetail } from '../hooks/useIssueDetail';
import { getTicketStatusBannerConfig } from '../types/issueDetail.types';

export type IssueDetailScreenProps = {
  ticketId: string;
};

export default function IssueDetailScreen({
  ticketId: rawTicketId,
}: IssueDetailScreenProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const [fallbackBackPressed, setFallbackBackPressed] = useState(false);

  const {
    ticketId,
    isAuthenticated,
    isOffline,
    isBackendConfigured,
    ticket,
    messages,
    draftMessage,
    replyError,
    reopenError,
    actionNotice,
    sessionExpiredNotice,
    isInitialLoading,
    isRefreshing,
    isSendingReply,
    isConfirmingResolution,
    isReopening,
    isMissingTicket,
    loadError,
    cachedRefreshError,
    messagesError,
    updateDraftMessage,
    sendReply,
    confirmResolved,
    submitReopen,
    clearReopenError,
    dismissActionNotice,
    dismissSessionExpiredNotice,
    refresh,
  } = useIssueDetail(rawTicketId);

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/support');
  }, []);

  const handleSignInPress = useCallback(() => {
    router.push({
      pathname: '/auth/phone',
      params: { context: 'account' },
    });
  }, []);

  const handleViewOrder = useCallback((orderId: string) => {
    router.push({
      pathname: '/orders/[orderId]',
      params: { orderId },
    });
  }, []);

  const statusBanner = ticket
    ? getTicketStatusBannerConfig(ticket.status)
    : null;

  const renderFallbackHeader = (titleText: string) => (
    <View
      style={[
        styles.fallbackHeader,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to Support"
        onPress={handleBackPress}
        onPressIn={() => setFallbackBackPressed(true)}
        onPressOut={() => setFallbackBackPressed(false)}
        style={[
          styles.fallbackBackBtn,
          {
            backgroundColor: fallbackBackPressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <Ionicons name="arrow-back" size={20} color={colors.onSurface} />
      </Pressable>
      <LahmText variant="headlineSm" color="onSurface">
        {titleText}
      </LahmText>
    </View>
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        {renderFallbackHeader('Support Issue')}
        <View style={styles.centerWrap}>
          {sessionExpiredNotice ? (
            <LahmBanner
              tone="warning"
              title="Session expired"
              message="Please sign in again to view your support request."
              action={
                <LahmButton
                  variant="tertiary"
                  label="Dismiss"
                  onPress={dismissSessionExpiredNotice}
                />
              }
            />
          ) : null}

          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <View
              style={[
                styles.guestIconCircle,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="chatbubbles-outline"
                size={26}
                color={colors.onSurfaceVariant}
              />
            </View>
            <LahmText
              variant="headlineSm"
              color="onSurface"
              style={styles.centeredText}
            >
              Sign in to view issue details
            </LahmText>
            <LahmText
              variant="bodyMd"
              color="onSurfaceVariant"
              style={styles.centeredText}
            >
              Verify your mobile number to read support responses, confirm resolutions, or send a follow-up note.
            </LahmText>
            <LahmButton
              variant="primary"
              label="Sign in to continue"
              fullWidth
              onPress={handleSignInPress}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!isBackendConfigured) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        {renderFallbackHeader('Support Issue')}
        <View style={styles.centerWrap}>
          <LahmEmptyState
            title="Support service unavailable"
            description="Backend API configuration is missing for this build. Return to Support & Help or check back later."
            actionLabel="Back to Support"
            onActionPress={handleBackPress}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!ticketId || isMissingTicket) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        {renderFallbackHeader('Support Issue')}
        <View style={styles.centerWrap}>
          <LahmEmptyState
            title="Support request not found"
            description="We could not locate this support request under your account."
            actionLabel="Back to Support"
            onActionPress={handleBackPress}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (isInitialLoading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        {renderFallbackHeader('Support Issue')}
        <View accessibilityLiveRegion="polite" style={styles.loadingWrap}>
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodyMd" color="onSurfaceVariant">
            Loading issue details...
          </LahmText>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !ticket) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        {renderFallbackHeader('Support Issue')}
        <View style={styles.centerWrap}>
          <LahmErrorState
            title="Could not load issue details"
            description={
              loadError ??
              'Unable to load this support request right now. Please try again.'
            }
            retryLabel="Retry"
            onRetry={() => {
              void refresh();
            }}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <IssueDetailHeader
        ticketNumber={ticket.ticketNumber}
        orderNumber={ticket.orderNumber}
        category={ticket.category}
        status={ticket.status}
        onBackPress={handleBackPress}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexContainer}
      >
        <ScrollView
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => {
                if (!isOffline) {
                  void refresh();
                }
              }}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 12 },
          ]}
        >
          {isOffline ? (
            <LahmBanner
              tone="warning"
              title="You are offline"
              message="Showing cached ticket details. Replies and resolution actions require a connection."
              icon={
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color={colors.warning}
                />
              }
            />
          ) : null}

          {cachedRefreshError ? (
            <LahmBanner
              tone="error"
              message={cachedRefreshError}
              action={
                <LahmButton
                  variant="tertiary"
                  label="Retry"
                  onPress={() => {
                    void refresh();
                  }}
                />
              }
            />
          ) : null}

          {actionNotice ? (
            <LahmBanner
              tone={actionNotice.tone}
              title={actionNotice.title}
              message={actionNotice.message}
              action={
                <LahmButton
                  variant="tertiary"
                  label="Dismiss"
                  onPress={dismissActionNotice}
                />
              }
            />
          ) : null}

          {ticket.status === 'resolved' ? (
            <ConfirmResolutionCard
              resolutionSummary={ticket.resolutionSummary}
              isConfirming={isConfirmingResolution}
              isReopening={isReopening}
              reopenError={reopenError}
              onConfirmResolved={confirmResolved}
              onSubmitReopen={submitReopen}
              onClearReopenError={clearReopenError}
            />
          ) : statusBanner ? (
            <View
              accessibilityRole="text"
              style={[
                styles.statusInfoBanner,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor:
                    statusBanner.tone === 'warning'
                      ? colors.warning
                      : colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name={statusBanner.iconName}
                size={20}
                color={
                  statusBanner.tone === 'warning'
                    ? colors.warning
                    : statusBanner.tone === 'neutral'
                      ? colors.onSurfaceVariant
                      : colors.primaryHover
                }
                style={styles.bannerIcon}
              />
              <View style={styles.bannerCopy}>
                <LahmText variant="labelSm" color="onSurface">
                  {statusBanner.title}
                </LahmText>
                <LahmText variant="bodySm" color="onSurfaceVariant">
                  {statusBanner.description}
                </LahmText>
              </View>
            </View>
          ) : null}

          <SubmittedIssueCard
            orderId={ticket.orderId}
            outletName={ticket.outletName}
            affectedItemSummary={ticket.affectedItemSummary}
            subject={ticket.subject}
            description={ticket.description}
            createdAt={ticket.createdAt}
            attachments={ticket.attachments}
            onViewOrder={ticket.orderId ? handleViewOrder : undefined}
          />

          <TicketMessageThread
            status={ticket.status}
            messages={messages}
            messagesError={messagesError}
            draftMessage={draftMessage}
            replyError={replyError}
            isSendingReply={isSendingReply}
            onChangeDraft={updateDraftMessage}
            onSendReply={sendReply}
            onRetryMessages={() => {
              void refresh();
            }}
          />

          <SupportContactCard
            ticketNumber={ticket.ticketNumber}
            supportContact={ticket.supportContact}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flexContainer: {
    flex: 1,
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
    borderBottomWidth: layout.hairlineWidth,
  },
  fallbackBackBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  guestCard: {
    borderRadius: radii.md,
    padding: spacing.gutterLg,
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  guestIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    gap: 20,
  },
  statusInfoBanner: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bannerIcon: {
    marginTop: 1,
  },
  bannerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
