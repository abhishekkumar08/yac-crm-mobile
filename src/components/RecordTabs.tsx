import { openRecord as open } from "@/nav.ts";
import { api } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { useSession } from "@/session.tsx";
import { formatDate, formatLoose, formatValue } from "@/format.ts";
import { Card, Empty, ErrorText, Field, Loading, Row } from "@/components/ui.tsx";
import { COPY } from "@/copy.ts";
import type { RecordTabProps } from "@/components/types.ts";
import type { Field as FieldMeta, ObjectSummary } from "@/types.ts";

const objectFor = (f: FieldMeta, id: string, objects: ObjectSummary[]) => {
  if (f.type !== "lookup" || !f.referenceTo || f.referenceTo === "user") return undefined;
  return /^[a-z_]+$/.test(f.referenceTo) ? f.referenceTo : objects.find((o) => id.startsWith(o.prefix))?.name;
};

export function DetailsTab({ meta, record }: RecordTabProps) {
  const { currency, objects } = useSession();
  const byName = new Map(meta.fields.map((f) => [f.name, f]));
  const system = meta.fields.filter((f) => f.system);
  return (
    <>
      {meta.layout.sections.map((section) => (
        <Card key={section.label} title={section.label}>
          {section.fields.map((n) => byName.get(n)).filter((f) => f !== undefined).map((f) => {
            const id = record[f.name];
            const target = typeof id === "string" ? objectFor(f, id, objects) : undefined;
            return (
              <Field key={f.name} label={f.label} value={formatValue(f, record, currency)}
                onPress={target ? () => open(target, String(id)) : undefined} />
            );
          })}
        </Card>
      ))}
      <Card>
        {system.map((f) => <Field key={f.name} label={f.label} value={formatValue(f, record, currency)} />)}
      </Card>
    </>
  );
}

export function RelatedTab({ meta, record }: RecordTabProps) {
  const { objects } = useSession();
  const related = useLoad(() => api.related(meta.name, record.id), [meta.name, record.id]);
  if (related.error) return <ErrorText message={related.error} onRetry={related.reload} />;
  if (!related.data) return <Loading />;
  const lists = related.data;
  const label = (name: string) => objects.find((o) => o.name === name)?.plural ?? name;
  if (!lists.length) return <Empty message={COPY.RECORD.NO_RELATED} />;
  return (
    <>
      {lists.map((list) => (
        <Card key={`${list.object}-${list.label}`} title={`${list.label ?? label(list.object)} (${list.total})`}>
          {list.records.length ? list.records.map((r, i) => (
            <Row key={r.id} title={r.name ?? COPY.COMMON.BLANK} last={i === list.records.length - 1}
              subtitle={list.columns.filter((c) => c !== "name").slice(0, 2).map((c) => formatLoose(r, c)).filter(Boolean).join(" · ")}
              onPress={() => open(list.object, r.id)} />
          )) : <Empty message={COPY.RECORD.NO_RELATED} />}
        </Card>
      ))}
    </>
  );
}

export function ActivityTab({ meta, record }: RecordTabProps) {
  const timeline = useLoad(() => api.timeline(meta.name, record.id), [meta.name, record.id]);
  if (timeline.error) return <ErrorText message={timeline.error} onRetry={timeline.reload} />;
  if (!timeline.data) return <Loading />;
  const items = timeline.data;
  if (!items.length) return <Empty message={COPY.RECORD.NO_ACTIVITY} />;
  return (
    <Card>
      {items.map((a, i) => {
        const when = String(a.due_date ?? a.start ?? a.createdAt ?? "");
        return (
          <Row key={a.id} icon={a.object === "event" ? "calendar" : a.type === "Call" ? "call" : "checkbox-outline"}
            title={a.name ?? COPY.COMMON.BLANK} subtitle={[a.status, a.$names?.who, a.$names?.owner].filter(Boolean).join(" · ")}
            meta={when ? formatDate(when, a.object === "event") : undefined} last={i === items.length - 1}
            onPress={() => open(a.object, a.id)} />
        );
      })}
    </Card>
  );
}
