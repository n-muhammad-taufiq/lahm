import { LahmApiError } from '@lahm/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { createOrderIdempotencyKey } from '../../cart/services/cartCheckout.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  confirmTicketResolution,
  fetchSupportTicketDetail,
  fetchSupportTicketMessages,
  hasSupportAccessToken,
  isSupportBackendConfigured,
  reopenSupportTicket,
  sendSupportTicketMessage,
} from '../services/support.service';
import type {
  SupportMessageItem,
  SupportTicketDetail,
} from '../types/issueDetail.types';
import { supportQueryKeys } from './useSupportHelp';

export type IssueActionNotice = {
  tone: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  message: string;
};

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export function useIssueDetail(rawTicketId: string) {
  const ticketId = rawTicketId.trim();
  const queryClient = useQueryClient();
  const isAuthenticated = useCustomerHomeStore((s) => s.isAuthenticated);
  const isOffline = useCustomerHomeStore((s) => s.isOffline);
  const isBackendConfigured = isSupportBackendConfigured();
  const hasToken = hasSupportAccessToken();
  const canQuery =
    Boolean(ticketId) && isAuthenticated && hasToken && isBackendConfigured;

  const [draftMessage, setDraftMessage] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [reopenError, setReopenError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<IssueActionNotice | null>(
    null,
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const pendingSendKeyRef = useRef<{ body: string; key: string } | null>(null);
  const pendingConfirmKeyRef = useRef<string | null>(null);
  const pendingReopenKeyRef = useRef<{ reason: string; key: string } | null>(
    null,
  );

  const handleSessionExpired = useCallback(() => {
    setSessionExpiredNotice(true);
    void clearAuthTokens().finally(() => {
      queryClient.removeQueries({ queryKey: supportQueryKeys.all });
    });
  }, [queryClient, setSessionExpiredNotice]);

  const invalidateTicketState = useCallback(() => {
    if (!ticketId) {
      return;
    }
    void queryClient.invalidateQueries({
      queryKey: supportQueryKeys.detail(ticketId),
    });
    void queryClient.invalidateQueries({
      queryKey: supportQueryKeys.messages(ticketId),
    });
    void queryClient.invalidateQueries({
      queryKey: supportQueryKeys.tickets(),
    });
  }, [queryClient, ticketId]);

  const ticketQuery = useQuery<SupportTicketDetail>({
    queryKey: supportQueryKeys.detail(ticketId || 'missing'),
    enabled: canQuery,
    retry: (failureCount, error) => {
      if (
        error instanceof LahmApiError &&
        (error.status === 401 || error.status === 403 || error.status === 404)
      ) {
        return false;
      }
      return failureCount < 1;
    },
    queryFn: async () => {
      try {
        return await fetchSupportTicketDetail(ticketId);
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          handleSessionExpired();
        }
        throw error;
      }
    },
  });

  const messagesQuery = useQuery<SupportMessageItem[]>({
    queryKey: supportQueryKeys.messages(ticketId || 'missing'),
    enabled: canQuery && Boolean(ticketQuery.data),
    retry: 1,
    queryFn: async () => {
      try {
        return await fetchSupportTicketMessages(ticketId);
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          handleSessionExpired();
        }
        throw error;
      }
    },
  });

  const ticket = ticketQuery.data ?? null;

  const messages = useMemo<SupportMessageItem[]>(() => {
    if (messagesQuery.data && messagesQuery.data.length > 0) {
      return messagesQuery.data;
    }
    return ticket?.messages ?? messagesQuery.data ?? [];
  }, [messagesQuery.data, ticket?.messages]);

  const sendMessageMutation = useMutation({
    mutationFn: async (messageBody: string) => {
      const idempotencyKey =
        pendingSendKeyRef.current?.body === messageBody
          ? pendingSendKeyRef.current.key
          : createOrderIdempotencyKey();
      pendingSendKeyRef.current = { body: messageBody, key: idempotencyKey };
      return sendSupportTicketMessage(
        ticketId,
        { message: messageBody },
        idempotencyKey,
      );
    },
    onSuccess: (createdMessage) => {
      pendingSendKeyRef.current = null;
      setReplyError(null);
      setDraftMessage('');
      queryClient.setQueryData<SupportMessageItem[]>(
        supportQueryKeys.messages(ticketId),
        (prev) =>
          prev
            ? [...prev.filter((item) => item.id !== createdMessage.id), createdMessage]
            : [createdMessage],
      );
      invalidateTicketState();
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingSendKeyRef.current = null;
        handleSessionExpired();
        return;
      }
      if (error instanceof LahmApiError && error.status === 409) {
        pendingSendKeyRef.current = null;
        invalidateTicketState();
      } else if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingSendKeyRef.current = null;
      }
      setReplyError(
        extractErrorMessage(
          error,
          'Could not send reply. Your message has been kept below so you can retry.',
        ),
      );
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const idempotencyKey =
        pendingConfirmKeyRef.current ?? createOrderIdempotencyKey();
      pendingConfirmKeyRef.current = idempotencyKey;
      return confirmTicketResolution(ticketId, idempotencyKey);
    },
    onSuccess: (updatedDetail) => {
      pendingConfirmKeyRef.current = null;
      if (updatedDetail) {
        queryClient.setQueryData(
          supportQueryKeys.detail(ticketId),
          updatedDetail,
        );
      }
      setActionNotice({
        tone: 'success',
        title: 'Issue closed',
        message:
          'Thank you for confirming. This request is now closed and saved in your support history.',
      });
      invalidateTicketState();
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingConfirmKeyRef.current = null;
        handleSessionExpired();
        return;
      }
      if (error instanceof LahmApiError && error.status === 409) {
        pendingConfirmKeyRef.current = null;
        invalidateTicketState();
      } else if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingConfirmKeyRef.current = null;
      }
      setActionNotice({
        tone: 'error',
        title: 'Could not confirm resolution',
        message: extractErrorMessage(
          error,
          'Please try again once your connection is stable.',
        ),
      });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: async (reason: string) => {
      const idempotencyKey =
        pendingReopenKeyRef.current?.reason === reason
          ? pendingReopenKeyRef.current.key
          : createOrderIdempotencyKey();
      pendingReopenKeyRef.current = { reason, key: idempotencyKey };
      return reopenSupportTicket(ticketId, reason, idempotencyKey);
    },
    onSuccess: (updatedDetail) => {
      pendingReopenKeyRef.current = null;
      setReopenError(null);
      if (updatedDetail) {
        queryClient.setQueryData(
          supportQueryKeys.detail(ticketId),
          updatedDetail,
        );
      }
      setActionNotice({
        tone: 'info',
        title: 'Issue reopened',
        message:
          'Your reason has been shared with Lahm Support and the ticket is open again.',
      });
      invalidateTicketState();
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingReopenKeyRef.current = null;
        handleSessionExpired();
        return;
      }
      if (error instanceof LahmApiError && error.status === 409) {
        pendingReopenKeyRef.current = null;
        invalidateTicketState();
      } else if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingReopenKeyRef.current = null;
      }
      setReopenError(
        extractErrorMessage(
          error,
          'Could not reopen this issue right now. Please try again.',
        ),
      );
    },
  });

  const updateDraftMessage = useCallback(
    (nextValue: string) => {
      setDraftMessage(nextValue);
      if (replyError) {
        setReplyError(null);
      }
    },
    [replyError, setDraftMessage, setReplyError],
  );

  const sendReply = useCallback(() => {
    if (!ticketId || sendMessageMutation.isPending) {
      return;
    }
    if (ticket?.status === 'closed') {
      setReplyError('Closed requests cannot accept new replies.');
      return;
    }
    const trimmed = draftMessage.trim();
    if (trimmed.length === 0) {
      setReplyError('Enter a note or message before sending.');
      return;
    }
    if (isOffline) {
      setReplyError(
        'You are offline. Your draft note is preserved; reconnect and tap Send.',
      );
      return;
    }
    setReplyError(null);
    sendMessageMutation.mutate(trimmed);
  }, [
    draftMessage,
    isOffline,
    sendMessageMutation,
    setReplyError,
    ticket?.status,
    ticketId,
  ]);

  const confirmResolved = useCallback(() => {
    if (!ticketId || confirmMutation.isPending) {
      return;
    }
    if (isOffline) {
      setActionNotice({
        tone: 'warning',
        title: 'Offline',
        message: 'Reconnect to confirm that this issue is resolved.',
      });
      return;
    }
    setActionNotice(null);
    confirmMutation.mutate();
  }, [confirmMutation, isOffline, setActionNotice, ticketId]);

  const submitReopen = useCallback(
    async (rawReason: string): Promise<boolean> => {
      if (!ticketId || reopenMutation.isPending) {
        return false;
      }
      const trimmed = rawReason.trim();
      if (trimmed.length < 5) {
        setReopenError(
          'Please share a short reason (at least 5 characters) explaining what still needs help.',
        );
        return false;
      }
      if (isOffline) {
        setReopenError('You are offline. Reconnect before reopening this issue.');
        return false;
      }
      setReopenError(null);
      try {
        await reopenMutation.mutateAsync(trimmed);
        return true;
      } catch {
        return false;
      }
    },
    [isOffline, reopenMutation, setReopenError, ticketId],
  );

  const clearReopenError = useCallback(() => {
    setReopenError(null);
  }, [setReopenError]);

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, [setActionNotice]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, [setSessionExpiredNotice]);

  const refresh = useCallback(async () => {
    if (!canQuery) {
      return;
    }
    await Promise.all([ticketQuery.refetch(), messagesQuery.refetch()]);
  }, [canQuery, messagesQuery, ticketQuery]);

  const isMissingTicket =
    ticketQuery.error instanceof LahmApiError &&
    ticketQuery.error.status === 404;

  const isInitialLoading =
    canQuery && ticketQuery.isLoading && ticket === null;

  const loadError =
    ticket === null && ticketQuery.isError
      ? extractErrorMessage(
          ticketQuery.error,
          'Could not load issue details right now.',
        )
      : null;

  const cachedRefreshError =
    ticket !== null && ticketQuery.isError
      ? extractErrorMessage(
          ticketQuery.error,
          'Could not refresh the latest ticket updates.',
        )
      : null;

  const messagesError =
    messagesQuery.isError && messages.length === 0
      ? extractErrorMessage(
          messagesQuery.error,
          'Could not load conversation messages.',
        )
      : null;

  return {
    ticketId,
    isAuthenticated: isAuthenticated && hasToken,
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
    isRefreshing: ticketQuery.isRefetching || messagesQuery.isRefetching,
    isSendingReply: sendMessageMutation.isPending,
    isConfirmingResolution: confirmMutation.isPending,
    isReopening: reopenMutation.isPending,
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
  };
}
