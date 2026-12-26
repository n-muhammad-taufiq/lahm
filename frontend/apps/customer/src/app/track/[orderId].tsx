import { useLocalSearchParams } from 'expo-router';
import LiveDeliveryTrackingScreen from '../../features/orders/screens/LiveDeliveryTrackingScreen';

export default function LiveDeliveryTrackingRoute() {
  const { orderId } = useLocalSearchParams<{ orderId?: string | string[] }>();
  const resolvedOrderId = Array.isArray(orderId)
    ? (orderId[0] ?? '')
    : (orderId ?? '');

  return <LiveDeliveryTrackingScreen orderId={resolvedOrderId} />;
}
