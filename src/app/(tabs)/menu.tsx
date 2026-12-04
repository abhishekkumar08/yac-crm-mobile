import Constants from "expo-constants";
import { router } from "expo-router";
import { StyleSheet, Text } from "react-native";
import { API_URL } from "@/api.ts";
import { useSession } from "@/session.tsx";
import { Button, Card, Field, Loading, Row, Screen } from "@/components/ui.tsx";
import { COPY } from "@/copy.ts";
import { colors } from "@/theme.ts";
import type { IconName } from "@/components/types.ts";

const ICONS: Record<string, IconName> = {
  account: "business", contact: "person", lead: "person-add", opportunity: "trending-up", case: "help-buoy", task: "checkbox-outline",
  event: "calendar", campaign: "megaphone", product: "cube", quote: "document-text", note: "create", pricebook: "pricetags",
};

export default function MenuScreen() {
  const { user, signOut, objects } = useSession();
  const list = objects.filter((o) => ICONS[o.name] || !o.name.includes("_"));
  return (
    <Screen>
      <Card>
        <Row icon="checkmark-done" title={COPY.MENU.APPROVALS} onPress={() => router.push("/approvals")} last />
      </Card>
      <Card title={COPY.MENU.OBJECTS}>
        {!objects.length ? <Loading /> : list.map((o, i) => (
          <Row key={o.name} icon={ICONS[o.name] ?? "folder-open"} title={o.plural} onPress={() => router.push(`/list/${o.name}`)} last={i === list.length - 1} />
        ))}
      </Card>
      <Card>
        <Field label={COPY.MENU.SIGNED_IN_AS} value={`${user?.name ?? ""} · ${user?.email ?? ""}`} />
        <Field label={COPY.MENU.SERVER} value={API_URL} />
        <Button kind="danger" label={COPY.AUTH.SIGN_OUT} onPress={signOut} />
      </Card>
      <Text style={st.version}>{COPY.MENU.VERSION(Constants.expoConfig?.version ?? "")}</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  version: { color: colors.muted, fontSize: 12, textAlign: "center" },
});
