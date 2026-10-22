import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { openRecord } from "@/nav.ts";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { timeAgo, errorMessage } from "@/format.ts";
import { Button, Card, Empty, ErrorText, Input, Loading, Notice, Screen, s } from "@/components/ui.tsx";
import { space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { Approval } from "@/types.ts";

export default function ApprovalsScreen() {
  const pending = useLoad(() => api.pendingApprovals(), [], { onFocus: true });
  const [notice, setNotice] = useState<string | null>(null);
  return (
    <Screen refreshing={pending.refreshing} onRefresh={pending.refresh}>
      <Notice message={notice} />
      <ErrorText message={pending.error} onRetry={pending.reload} />
      {pending.loading && !pending.data ? <Loading /> : null}
      {pending.data && !pending.data.length ? <Empty message={COPY.APPROVALS.EMPTY} /> : null}
      {pending.data?.map((a) => (
        <Request key={a.id} request={a} onDone={async (msg) => { setNotice(msg); await pending.reload(); }} />
      ))}
    </Screen>
  );
}

function Request({ request, onDone }: { request: Approval; onDone: (msg: string) => Promise<void> }) {
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const decide = async (decision: "approve" | "reject") => {
    setBusy(decision);
    setError(null);
    try {
      await api.decide(request.id, decision, comment.trim());
      await onDone(COPY.APPROVALS.DONE[decision]);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(null);
    }
  };
  return (
    <Card>
      <Text style={[s.rowTitle, s.link]} onPress={() => openRecord(request.object, request.recordId)} accessibilityRole="link">
        {request.recordName}
      </Text>
      <Text style={s.muted}>{COPY.APPROVALS.SUBMITTED_BY(request.submittedByName ?? "", timeAgo(request.submittedAt))}</Text>
      <Input value={comment} onChangeText={setComment} placeholder={COPY.APPROVALS.COMMENT} accessibilityLabel={COPY.APPROVALS.COMMENT} multiline />
      <ErrorText message={error} />
      <View style={st.buttons}>
        <View style={st.flex}><Button label={COPY.APPROVALS.APPROVE} icon="checkmark" onPress={() => decide("approve")} busy={busy === "approve"} disabled={busy !== null} /></View>
        <View style={st.flex}><Button kind="danger" label={COPY.APPROVALS.REJECT} icon="close" onPress={() => decide("reject")} busy={busy === "reject"} disabled={busy !== null} /></View>
      </View>
    </Card>
  );
}

const st = StyleSheet.create({
  buttons: { flexDirection: "row", gap: space.sm },
  flex: { flex: 1 },
});
