import { useLocalSearchParams } from 'expo-router';
import OrderDetailScreen from '../../features/orders/screens/OrderDetailScreen';

export default function OrderDetailRoute() {
  const { orderId } = useLocalSearchParams<{ orderId?: string | string[] }>();
  const resolvedOrderId = Array.isArray(orderId)
    ? (orderId[0] ?? '')
    : (orderId ?? '');

  return <OrderDetailScreen orderId={resolvedOrderId} />;
}
