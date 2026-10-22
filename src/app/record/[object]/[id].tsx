import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { useSession } from "@/session.tsx";
import { todayIso, formatValue, errorMessage } from "@/format.ts";
import { Button, Chips, ErrorText, Loading, Notice, Screen } from "@/components/ui.tsx";
import { DetailsTab, RelatedTab, ActivityTab } from "@/components/RecordTabs.tsx";
import { ChatterTab } from "@/components/Chatter.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";

type Tab = keyof typeof COPY.RECORD.TABS;
const TABS = (Object.keys(COPY.RECORD.TABS) as Tab[]).map((value) => ({ value, label: COPY.RECORD.TABS[value] }));
const PEOPLE = new Set(["contact", "lead"]);

export default function RecordScreen() {
  const { object, id } = useLocalSearchParams<{ object: string; id: string }>();
  const { currency } = useSession();
  const [tab, setTab] = useState<Tab>("details");
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const page = useLoad(async () => {
    const [meta, record, approval] = await Promise.all([api.object(object), api.record(object, id), api.approvalState(object, id)]);
    return { meta, record, canSubmit: approval.hasProcess && !approval.history.some((h) => h.status === "pending") };
  }, [object, id], { onFocus: true });

  if (page.error && !page.data) return <Screen><ErrorText message={page.error} onRetry={page.reload} /></Screen>;
  if (!page.data) return <Loading />;
  const { meta, record, canSubmit } = page.data;

  const newTask = (extra: Record<string, unknown>) => {
    const link = object === "task" || object === "event" ? {} : PEOPLE.has(object) ? { who: record.id } : { what: record.id };
    const names = PEOPLE.has(object) ? { who: record.name } : { what: record.name };
    router.push({ pathname: "/edit/[object]", params: { object: "task", defaults: JSON.stringify({ ...link, ...extra }), names: JSON.stringify(names) } });
  };

  const submitForApproval = async () => {
    setSubmitting(true);
    setActionError(null);
    try {
      await api.submitForApproval(object, id, "");
      setNotice(COPY.RECORD.SUBMITTED);
      await page.reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const highlights = meta.layout.highlights.map((n) => meta.fields.find((f) => f.name === n)).filter((f) => f !== undefined);

  return (
    <Screen refreshing={page.refreshing} onRefresh={page.refresh}>
      <Stack.Screen options={{
        title: meta.label,
        headerRight: () => <Text style={st.edit} onPress={() => router.push({ pathname: "/edit/[object]", params: { object, id } })}
          accessibilityRole="button">{COPY.COMMON.EDIT}</Text>,
      }} />
      <View style={st.hero}>
        <Text style={st.kind}>{meta.label}</Text>
        <Text style={st.title} accessibilityRole="header" selectable>{record.name}</Text>
        <View style={st.highlights}>
          {highlights.map((f) => (
            <View key={f.name} style={st.highlight}>
              <Text style={st.hLabel}>{f.label}</Text>
              <Text style={st.hValue} numberOfLines={1}>{formatValue(f, record, currency) || COPY.COMMON.BLANK}</Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.actions}>
        {object !== "task" ? <Button small kind="secondary" icon="call" label={COPY.RECORD.LOG_CALL}
          onPress={() => newTask({ subject: COPY.RECORD.CALL_SUBJECT, type: "Call", status: "Completed", due_date: todayIso() })} /> : null}
        {object !== "task" ? <Button small kind="secondary" icon="add-circle" label={COPY.RECORD.NEW_TASK} onPress={() => newTask({})} /> : null}
        {canSubmit ? <Button small kind="secondary" icon="send" label={COPY.RECORD.SUBMIT_APPROVAL} onPress={submitForApproval} busy={submitting} /> : null}
      </ScrollView>
      <Notice message={notice} />
      <ErrorText message={actionError} />
      <Chips options={TABS} value={tab} onChange={setTab} />
      {tab === "details" ? <DetailsTab meta={meta} record={record} /> : null}
      {tab === "related" ? <RelatedTab meta={meta} record={record} /> : null}
      {tab === "chatter" ? <ChatterTab meta={meta} record={record} /> : null}
      {tab === "activity" ? <ActivityTab meta={meta} record={record} /> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  edit: { color: colors.brand, fontSize: 17, fontWeight: "600", paddingHorizontal: space.md },
  hero: { gap: space.xs },
  kind: { color: colors.muted, fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5 },
  title: { fontSize: 24, fontWeight: "800", color: colors.ink },
  highlights: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, marginTop: space.sm },
  highlight: { backgroundColor: colors.card, borderRadius: 10, paddingVertical: space.sm, paddingHorizontal: space.md, minWidth: "47%", flexGrow: 1, flexBasis: "47%", borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  hLabel: { fontSize: 12, color: colors.muted },
  hValue: { fontSize: 15, fontWeight: "600", color: colors.ink },
  actions: { gap: space.sm },
});
