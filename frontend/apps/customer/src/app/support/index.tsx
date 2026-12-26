import { useLocalSearchParams } from 'expo-router';
import SupportOrderHelpScreen from '../../features/support/screens/SupportOrderHelpScreen';

export default function SupportRoute() {
  const { orderId } = useLocalSearchParams<{ orderId?: string | string[] }>();
  const resolvedOrderId = Array.isArray(orderId)
    ? (orderId[0] ?? null)
    : (orderId ?? null);

  return <SupportOrderHelpScreen routeOrderId={resolvedOrderId} />;
}
