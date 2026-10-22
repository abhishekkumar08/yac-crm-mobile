import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api.ts";
import { useDebounced, useLoad } from "@/hooks.ts";
import { useSession } from "@/session.tsx";
import { formatValue, errorMessage } from "@/format.ts";
import { openRecord } from "@/nav.ts";
import { Chips, Empty, ErrorText, Input, Loading, Row, s } from "@/components/ui.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { CrmRecord, ObjectMeta } from "@/types.ts";

const PAGE = 30;
const SORTS = ["view", "name:asc", "updated_at:desc"] as const;

export function RecordList({ object }: { object: string }) {
  const meta = useLoad(() => api.object(object), [object]);
  if (meta.error) return <View style={st.pad}><ErrorText message={meta.error} onRetry={meta.reload} /></View>;
  if (!meta.data) return <Loading />;
  return <List meta={meta.data} />;
}

function List({ meta }: { meta: ObjectMeta }) {
  const { currency } = useSession();
  const [view, setView] = useState(meta.views[0]?.id ?? "");
  const [sort, setSort] = useState<(typeof SORTS)[number]>("view");
  const [q, setQ] = useState("");
  const query = useDebounced(q.trim());
  const [records, setRecords] = useState<CrmRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const columns = (meta.views.find((v) => v.id === view)?.columns ?? []).filter((c) => c !== meta.nameField && c !== "name");
  const fields = columns.map((c) => meta.fields.find((f) => f.name === c)).filter((f) => f !== undefined).slice(0, 3);

  const fetchPage = useCallback(async (offset: number) => {
    const res = await api.list(meta.name, { view, q: query, sort: sort === "view" ? undefined : sort, limit: PAGE, offset });
    setRecords((prev) => (offset ? [...prev, ...res.records] : res.records));
    setTotal(res.total);
  }, [meta.name, view, query, sort]);

  const run = useCallback(async (offset: number) => {
    try {
      await fetchPage(offset);
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchPage]);

  useEffect(() => { setLoading(true); run(0); }, [run]);

  const header = (
    <View style={st.head}>
      <Input value={q} onChangeText={setQ} placeholder={COPY.LIST.SEARCH(meta.plural)} accessibilityLabel={COPY.COMMON.SEARCH}
        autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      {meta.views.length > 1 ? <Chips options={meta.views.map((v) => ({ value: v.id, label: v.name }))} value={view} onChange={setView} /> : null}
      <View style={st.bar}>
        <Text style={s.meta}>{COPY.COMMON.RECORDS(total)}</Text>
        <Pressable onPress={() => setSort(SORTS[(SORTS.indexOf(sort) + 1) % SORTS.length])} accessibilityRole="button" style={st.sort}>
          <Ionicons name="swap-vertical" size={14} color={colors.brand} />
          <Text style={s.link}>{COPY.LIST.SORT[sort]}</Text>
        </Pressable>
      </View>
      <ErrorText message={error} onRetry={() => run(0)} />
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ title: meta.plural, headerRight: () => <NewButton object={meta.name} label={meta.label} /> }} />
      <FlatList
        style={s.screen}
        contentContainerStyle={st.list}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        data={records}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={header}
        ListEmptyComponent={loading ? <Loading /> : <Empty message={COPY.LIST.EMPTY} />}
        renderItem={({ item, index }) => (
          <View style={[st.item, index === 0 && st.first, index === records.length - 1 && st.lastItem]}>
            <Row title={item.name ?? COPY.COMMON.BLANK} last={index === records.length - 1}
              subtitle={fields.map((f) => formatValue(f, item, currency)).filter(Boolean).join(" · ")}
              onPress={() => openRecord(meta.name, item.id)} />
          </View>
        )}
        onEndReachedThreshold={0.4}
        onEndReached={() => { if (!loading && records.length < total) run(records.length); }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); run(0); }} />}
      />
    </>
  );
}

const NewButton = ({ object, label }: { object: string; label: string }) => (
  <Pressable onPress={() => router.push(`/edit/${object}`)} accessibilityRole="button" accessibilityLabel={`${COPY.COMMON.NEW} ${label}`} hitSlop={12} style={st.headerRight}>
    <Ionicons name="add" size={26} color={colors.brand} />
  </Pressable>
);

const st = StyleSheet.create({
  pad: { padding: space.lg },
  list: { padding: space.lg, paddingBottom: space.xl * 2 },
  head: { gap: space.sm, marginBottom: space.md },
  bar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sort: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: space.xs },
  item: { backgroundColor: colors.card, paddingHorizontal: space.lg, borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  first: { borderTopLeftRadius: 14, borderTopRightRadius: 14, borderTopWidth: StyleSheet.hairlineWidth },
  lastItem: { borderBottomLeftRadius: 14, borderBottomRightRadius: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRight: { paddingHorizontal: space.md },
});
