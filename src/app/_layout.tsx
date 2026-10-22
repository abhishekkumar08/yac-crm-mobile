import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "@/session.tsx";
import { Loading } from "@/components/ui.tsx";
import { colors } from "@/theme.ts";
import { COPY } from "@/copy.ts";

function Root() {
  const { user } = useSession();
  if (user === undefined) return <Loading />;
  return (
    <Stack screenOptions={{ headerTintColor: colors.brand, headerTitleStyle: { color: colors.ink }, contentStyle: { backgroundColor: colors.bg }, headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Protected guard={Boolean(user)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="list/[object]" />
        <Stack.Screen name="record/[object]/[id]" options={{ title: "" }} />
        <Stack.Screen name="edit/[object]" options={{ presentation: "modal" }} />
        <Stack.Screen name="approvals" options={{ title: COPY.APPROVALS.TITLE }} />
      </Stack.Protected>
      <Stack.Protected guard={!user}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Root />
    </SessionProvider>
  );
}
