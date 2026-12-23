import { AlarmEditor } from '@/components/AlarmEditor';
import { useLocalSearchParams } from 'expo-router';

export default function EditAlarmScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AlarmEditor alarmId={id} />;
}
