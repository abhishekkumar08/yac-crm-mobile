import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme.ts";
import { useSession } from "@/session.tsx";
import { COPY } from "@/copy.ts";
import type { IconName } from "@/components/types.ts";

const icon = (name: IconName) => ({ focused, size }: { focused: boolean; size: number }) => <Ionicons name={name} color={focused ? colors.brand : colors.muted} size={size} />;

export default function TabsLayout() {
  const { unread } = useSession();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.brand, headerTitleStyle: { color: colors.ink }, sceneStyle: { backgroundColor: colors.bg } }}>
      <Tabs.Screen name="index" options={{ title: COPY.TABS.HOME, tabBarIcon: icon("home") }} />
      <Tabs.Screen name="opportunities" options={{ title: COPY.TABS.OPPORTUNITIES, tabBarIcon: icon("trending-up") }} />
      <Tabs.Screen name="accounts" options={{ title: COPY.TABS.ACCOUNTS, tabBarIcon: icon("business") }} />
      <Tabs.Screen name="notifications" options={{ title: COPY.TABS.NOTIFICATIONS, tabBarIcon: icon("notifications"), tabBarBadge: unread || undefined }} />
      <Tabs.Screen name="menu" options={{ title: COPY.TABS.MENU, tabBarIcon: icon("menu") }} />
    </Tabs>
  );
}
