import { useLocalSearchParams } from "expo-router";
import { RecordList } from "@/components/RecordList.tsx";

export default function ListScreen() {
  const { object } = useLocalSearchParams<{ object: string }>();
  return <RecordList object={object} />;
}
