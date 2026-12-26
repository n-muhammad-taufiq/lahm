import { useLocalSearchParams } from 'expo-router';
import IssueDetailScreen from '../../features/support/screens/IssueDetailScreen';

export default function SupportTicketDetailRoute() {
  const params = useLocalSearchParams<{ ticketId?: string | string[] }>();
  const rawTicketId = Array.isArray(params.ticketId)
    ? params.ticketId[0]
    : params.ticketId;

  return <IssueDetailScreen ticketId={rawTicketId ?? ''} />;
}
