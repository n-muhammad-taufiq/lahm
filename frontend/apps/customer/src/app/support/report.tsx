import { useLocalSearchParams } from 'expo-router';
import ReportIssueScreen from '../../features/support/screens/ReportIssueScreen';

export default function ReportIssueRoute() {
  const { orderId, flow, topic } = useLocalSearchParams<{
    orderId?: string | string[];
    flow?: string | string[];
    topic?: string | string[];
  }>();

  const resolvedOrderId = Array.isArray(orderId)
    ? (orderId[0] ?? null)
    : (orderId ?? null);
  const resolvedFlow = Array.isArray(flow) ? (flow[0] ?? null) : (flow ?? null);
  const resolvedTopic = Array.isArray(topic)
    ? (topic[0] ?? null)
    : (topic ?? null);

  return (
    <ReportIssueScreen
      routeOrderId={resolvedOrderId}
      initialFlow={resolvedFlow}
      initialTopic={resolvedTopic}
    />
  );
}
