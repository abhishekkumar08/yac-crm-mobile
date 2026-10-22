import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { useSession } from "@/session.tsx";
import { formatDate, money, todayIso } from "@/format.ts";
import { openRecord } from "@/nav.ts";
import { Card, Empty, ErrorText, Loading, Notice, Row, Screen } from "@/components/ui.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { CrmRecord } from "@/types.ts";

const open = (r: { object: string; id: string }) => openRecord(r.object, r.id);

export default function HomeScreen() {
  const { user, currency, refreshUnread } = useSession();
  const home = useLoad(async () => {
    const [data, approvals] = await Promise.all([api.home(), api.pendingApprovals(), refreshUnread()]);
    return { ...data, approvals: approvals.length };
  }, [], { onFocus: true });
  const h = home.data;

  return (
    <Screen refreshing={home.refreshing} onRefresh={home.refresh}>
      <Text style={st.greeting} accessibilityRole="header">{COPY.HOME.GREETING(user?.name ?? "")}</Text>
      <ErrorText message={home.error} onRetry={home.reload} />
      {home.loading && !h ? <Loading /> : null}
      {h ? (
        <>
          {h.approvals ? (
            <Card>
              <Row icon="checkmark-done" title={COPY.HOME.APPROVALS(h.approvals)} onPress={() => router.push("/approvals")} last />
            </Card>
          ) : null}
          <Card title={COPY.HOME.QUARTER}>
            <View style={st.stats}>
              <Stat label={COPY.HOME.CLOSED_WON} value={money(h.quarter.closedWon, currency)} />
              <Stat label={COPY.HOME.OPEN} value={money(h.quarter.open, currency)} />
            </View>
            <Text style={st.range}>{`${formatDate(h.quarter.from)} – ${formatDate(h.quarter.to)}`}</Text>
          </Card>
          {h.assistant.length ? (
            <Card title={COPY.HOME.ASSISTANT}>
              {h.assistant.map((a, i) => (
                <View key={a.kind}>
                  <Notice message={(COPY.HOME.ASSIST[a.kind] ?? COPY.HOME.ASSIST_FALLBACK)(a.count)} />
                  {a.records.slice(0, 3).map((r, j) => (
                    <Row key={r.id} title={r.name ?? ""} subtitle={r.$names?.what ?? undefined} onPress={() => open(r)}
                      last={i === h.assistant.length - 1 && j === Math.min(a.records.length, 3) - 1} />
                  ))}
                </View>
              ))}
            </Card>
          ) : null}
          <Card title={COPY.HOME.TASKS}>
            {h.tasks.length ? h.tasks.map((t, i) => <TaskRow key={t.id} task={t} last={i === h.tasks.length - 1} />) : <Empty message={COPY.HOME.NO_TASKS} />}
          </Card>
          <Card title={COPY.HOME.EVENTS}>
            {h.events.length ? h.events.map((e, i) => (
              <Row key={e.id} icon="calendar" title={e.name ?? ""} subtitle={[formatDate(String(e.start), true), e.location].filter(Boolean).join(" · ")}
                onPress={() => open(e)} last={i === h.events.length - 1} />
            )) : <Empty message={COPY.HOME.NO_EVENTS} />}
          </Card>
          <Card title={COPY.HOME.KEY_DEALS}>
            {h.keyDeals.length ? h.keyDeals.map((d, i) => (
              <Row key={d.id} icon="trending-up" title={d.name ?? ""} subtitle={[d.$names?.account, d.stage].filter(Boolean).join(" · ")}
                meta={d.amount == null ? undefined : money(Number(d.amount), (d.currency_iso_code as string) ?? currency)}
                onPress={() => open(d)} last={i === h.keyDeals.length - 1} />
            )) : <Empty message={COPY.HOME.NO_DEALS} />}
          </Card>
          {h.recent.length ? (
            <Card title={COPY.HOME.RECENT}>
              {h.recent.map((r, i) => <Row key={r.id} title={r.name} subtitle={r.object} onPress={() => open(r)} last={i === h.recent.length - 1} />)}
            </Card>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function TaskRow({ task, last }: { task: CrmRecord; last: boolean }) {
  const due = task.due_date ? String(task.due_date) : "";
  const overdue = due && due < todayIso();
  return (
    <Row icon="checkbox-outline" title={task.name ?? ""} last={last} onPress={() => open(task)}
      subtitle={[task.$names?.what, task.status].filter(Boolean).join(" · ")}
      meta={due ? `${overdue ? `${COPY.HOME.OVERDUE} · ` : ""}${formatDate(due)}` : undefined} />
  );
}

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View style={st.stat}>
    <Text style={st.statValue}>{value}</Text>
    <Text style={st.statLabel}>{label}</Text>
  </View>
);

const st = StyleSheet.create({
  greeting: { fontSize: 28, fontWeight: "800", color: colors.ink },
  stats: { flexDirection: "row", gap: space.md },
  stat: { flex: 1, backgroundColor: colors.bg, borderRadius: 10, padding: space.md, gap: 2 },
  statValue: { fontSize: 20, fontWeight: "700", color: colors.ink, fontVariant: ["tabular-nums"] },
  statLabel: { fontSize: 13, color: colors.muted },
  range: { fontSize: 12, color: colors.muted },
});
