import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useNavigation } from "expo-router";
import { openRecord } from "@/nav.ts";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { useSession } from "@/session.tsx";
import { timeAgo, errorMessage } from "@/format.ts";
import { Card, Empty, ErrorText, Loading, Row, Screen, s } from "@/components/ui.tsx";
import { COPY } from "@/copy.ts";
import type { Notification } from "@/types.ts";

const RECORD_LINK = /^\/r\/([a-z_]+)\/([A-Za-z0-9]+)$/;

export default function NotificationsScreen() {
  const nav = useNavigation();
  const { refreshUnread } = useSession();
  const list = useLoad(async () => {
    const data = await api.notifications();
    await refreshUnread();
    return data;
  }, [], { onFocus: true });
  const [error, setError] = useState<string | null>(null);
  const unread = list.data?.unread ?? 0;

  useEffect(() => {
    nav.setOptions({
      headerRight: unread ? () => <Text style={[s.link, st.headerBtn]} onPress={() => markRead()} accessibilityRole="button">{COPY.NOTIFICATIONS.MARK_ALL}</Text> : undefined,
    });
  }, [nav, unread]);

  const markRead = async (ids?: string[]) => {
    try {
      await api.markRead(ids);
      await list.reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const openItem = (n: Notification) => {
    if (!n.read) markRead([n.id]);
    const m = n.link ? RECORD_LINK.exec(n.link) : null;
    if (m) openRecord(m[1], m[2]);
  };

  const items = list.data?.items ?? [];
  return (
    <Screen refreshing={list.refreshing} onRefresh={list.refresh}>
      <ErrorText message={list.error ?? error} onRetry={list.reload} />
      {list.loading && !list.data ? <Loading /> : null}
      {list.data ? (
        <Card>
          {items.length ? items.map((n, i) => (
            <Row key={n.id} icon={n.type === "approval" ? "checkmark-done" : n.type === "mention" ? "at" : n.read ? "notifications-outline" : "notifications"}
              title={n.title} subtitle={[n.body, timeAgo(n.createdAt)].filter(Boolean).join(" · ")}
              meta={n.read ? undefined : "●"} onPress={() => openItem(n)} last={i === items.length - 1} />
          )) : <Empty message={COPY.NOTIFICATIONS.EMPTY} />}
        </Card>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({ headerBtn: { paddingHorizontal: 16 } });
