import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { encodeMentions, mentionSegments, timeAgo, errorMessage } from "@/format.ts";
import { Button, Card, Empty, ErrorText, Input, Loading, Row } from "@/components/ui.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { RecordTabProps } from "@/components/types.ts";
import type { FeedItem, Mention, User } from "@/types.ts";

const TRIGGER = /@([\w.]*)$/;

export function ChatterTab({ meta, record }: RecordTabProps) {
  const feed = useLoad(() => Promise.all([api.feed(meta.name, record.id), api.users()]), [meta.name, record.id]);
  if (feed.error && !feed.data) return <ErrorText message={feed.error} onRetry={feed.reload} />;
  if (!feed.data) return <Loading />;
  const [{ items }, users] = feed.data;
  return (
    <>
      <Composer users={users} placeholder={COPY.FEED.PLACEHOLDER} action={COPY.FEED.POST}
        send={async (body) => { await api.post(meta.name, record.id, body); await feed.reload(); }} />
      {items.length ? items.map((item) => <Post key={item.id} item={item} users={users} reload={feed.reload} />) : <Empty message={COPY.FEED.EMPTY} />}
    </>
  );
}

function Composer({ users, placeholder, action, send }: { users: User[]; placeholder: string; action: string; send: (body: string) => Promise<void> }) {
  const [text, setText] = useState("");
  const [mentions, setMentions] = useState<Mention[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const typing = TRIGGER.exec(text)?.[1];
  const matches = typing === undefined ? [] : users.filter((u) => u.name.toLowerCase().includes(typing.toLowerCase())).slice(0, 5);

  const pick = (u: User) => {
    setText(text.replace(TRIGGER, `@${u.name} `));
    setMentions((m) => (m.some((x) => x.id === u.id) ? m : [...m, { id: u.id, name: u.name }]));
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await send(encodeMentions(text.trim(), mentions));
      setText("");
      setMentions([]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={st.composer}>
      <Input value={text} onChangeText={setText} placeholder={placeholder} accessibilityLabel={placeholder} multiline />
      {matches.length ? (
        <View style={st.suggest}>
          {matches.map((u, i) => <Row key={u.id} icon="person-circle" title={u.name} subtitle={u.roleName} onPress={() => pick(u)} last={i === matches.length - 1} />)}
        </View>
      ) : null}
      <ErrorText message={error} />
      <Button small label={action} onPress={submit} busy={busy} disabled={!text.trim()} />
    </View>
  );
}

function Body({ text }: { text: string }) {
  return (
    <Text style={st.body} selectable>
      {mentionSegments(text).map((seg, i) => <Text key={i} style={seg.userId ? st.mention : undefined}>{seg.text}</Text>)}
    </Text>
  );
}

function Post({ item, users, reload }: { item: FeedItem; users: User[]; reload: () => Promise<void> }) {
  const [commenting, setCommenting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const like = async () => {
    try {
      await api.like(item.id);
      await reload();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Card>
      <View style={st.head}>
        <Ionicons name="person-circle" size={32} color={colors.brand} />
        <View style={st.headText}>
          <Text style={st.author}>{item.authorName}</Text>
          <Text style={st.time}>{timeAgo(item.createdAt)}</Text>
        </View>
      </View>
      {item.body ? <Body text={item.body} /> : null}
      {item.changes?.map((c) => (
        <Text key={c.field} style={st.change}>{COPY.FEED.CHANGED(c.label ?? c.field, String(c.from ?? ""), String(c.to ?? ""))}</Text>
      ))}
      <View style={st.actions}>
        <Pressable onPress={like} style={st.action} accessibilityRole="button" hitSlop={8}>
          <Ionicons name={item.likedByMe ? "heart" : "heart-outline"} size={18} color={colors.brand} />
          <Text style={st.actionText}>{`${item.likedByMe ? COPY.FEED.LIKED : COPY.FEED.LIKE}${item.likes ? ` · ${item.likes}` : ""}`}</Text>
        </Pressable>
        <Pressable onPress={() => setCommenting(!commenting)} style={st.action} accessibilityRole="button" hitSlop={8}>
          <Ionicons name="chatbubble-outline" size={18} color={colors.brand} />
          <Text style={st.actionText}>{`${COPY.FEED.COMMENT}${item.comments.length ? ` · ${item.comments.length}` : ""}`}</Text>
        </Pressable>
      </View>
      <ErrorText message={error} />
      {item.comments.map((c) => (
        <View key={c.id} style={st.comment}>
          <Text style={st.author}>{c.authorName} <Text style={st.time}>{timeAgo(c.createdAt)}</Text></Text>
          <Body text={c.body} />
        </View>
      ))}
      {commenting ? (
        <Composer users={users} placeholder={COPY.FEED.COMMENT_PLACEHOLDER} action={COPY.FEED.COMMENT}
          send={async (body) => { await api.comment(item.id, body); await reload(); }} />
      ) : null}
    </Card>
  );
}

const st = StyleSheet.create({
  composer: { gap: space.sm },
  suggest: { backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: space.md, borderWidth: 1, borderColor: colors.line },
  head: { flexDirection: "row", alignItems: "center", gap: space.sm },
  headText: { flex: 1 },
  author: { fontWeight: "700", color: colors.ink, fontSize: 15 },
  time: { color: colors.muted, fontSize: 12, fontWeight: "400" },
  body: { fontSize: 16, color: colors.ink, lineHeight: 22 },
  mention: { color: colors.brand, fontWeight: "700" },
  change: { color: colors.muted, fontSize: 14, fontStyle: "italic" },
  actions: { flexDirection: "row", gap: space.lg, paddingTop: space.xs },
  action: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32 },
  actionText: { color: colors.brand, fontWeight: "600", fontSize: 14 },
  comment: { backgroundColor: colors.bg, borderRadius: 10, padding: space.md, gap: 2 },
});
