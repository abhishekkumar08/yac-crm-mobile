import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { api, ApiError } from "@/api.ts";
import { useLoad } from "@/hooks.ts";
import { isEditable, toForm, toPatch, errorMessage } from "@/format.ts";
import { Card, ErrorText, Loading, Screen } from "@/components/ui.tsx";
import { FieldEditor } from "@/components/FieldEditor.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { CrmRecord, Field, FormValues } from "@/types.ts";

type Params = { object: string; id?: string; defaults?: string; names?: string };
const parse = (json?: string) => (json ? JSON.parse(json) as Record<string, unknown> : {});
const leave = (object: string, id?: string) => {
  if (router.canGoBack()) router.back();
  else router.replace(id ? `/record/${object}/${id}` : `/list/${object}`);
};

export default function EditScreen() {
  const { object, id, defaults, names } = useLocalSearchParams<Params>();
  const page = useLoad(async () => {
    const [meta, record] = await Promise.all([api.object(object), id ? api.record(object, id) : undefined]);
    return { meta, record };
  }, [object, id]);
  const [form, setForm] = useState<FormValues>({});
  const [display, setDisplay] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!page.data) return;
    const { meta, record } = page.data;
    const preset = parse(defaults);
    const base: Partial<CrmRecord> = record ?? Object.fromEntries(meta.fields
      .filter((f) => f.defaultValue !== null && f.defaultValue !== undefined && !String(f.defaultValue).includes("("))
      .map((f) => [f.name, f.defaultValue]));
    const values = { ...base, ...preset };
    setForm(Object.fromEntries(meta.fields.filter(isEditable).map((f) => [f.name, toForm(f, values)])));
    setDisplay(Object.fromEntries(Object.entries({ ...record?.$names, ...parse(names) }).map(([k, v]) => [k, String(v ?? "")])));
  }, [page.data, defaults, names]);

  if (page.error) return <Screen><ErrorText message={page.error} onRetry={page.reload} /></Screen>;
  if (!page.data) return <Loading />;
  const { meta, record } = page.data;
  const byName = new Map(meta.fields.map((f) => [f.name, f]));

  const save = async () => {
    setSaving(true);
    setError(null);
    setErrors({});
    try {
      const patch = toPatch(meta.fields, form, record ?? {});
      if (record) {
        if (Object.keys(patch).length) await api.update(object, record.id, patch);
        leave(object, record.id);
      } else {
        const created = await api.create(object, patch);
        router.replace(`/record/${object}/${created.id}`);
      }
    } catch (e) {
      if (e instanceof ApiError) setErrors(e.fields);
      setError(e instanceof ApiError && Object.keys(e.fields).length ? COPY.COMMON.FIX_FIELDS : errorMessage(e));
      setSaving(false);
    }
  };

  const unplaced = Object.entries(errors).filter(([k]) => !meta.layout.sections.some((sec) => sec.fields.includes(k)));

  return (
    <KeyboardAvoidingView style={st.flex} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={80}>
      <Stack.Screen options={{
        title: record ? COPY.EDIT.EDIT_TITLE(meta.label) : COPY.EDIT.NEW_TITLE(meta.label),
        headerLeft: () => <Text style={st.headerBtn} onPress={() => leave(object, id)} accessibilityRole="button">{COPY.COMMON.CANCEL}</Text>,
        headerRight: () => saving ? <Loading /> : <Text style={[st.headerBtn, st.save]} onPress={save} accessibilityRole="button">{COPY.COMMON.SAVE}</Text>,
      }} />
      <Screen>
        <ErrorText message={error} />
        {unplaced.map(([k, v]) => <ErrorText key={k} message={v} />)}
        {meta.layout.sections.map((section) => {
          const fields = section.fields.map((n) => byName.get(n)).filter((f): f is Field => f !== undefined && isEditable(f));
          if (!fields.length) return null;
          return (
            <Card key={section.label} title={section.label}>
              {fields.map((f) => (
                <FieldEditor key={f.name} field={f} value={form[f.name]} display={display[f.name]} error={errors[f.name]}
                  onChange={(v, d) => {
                    setForm((prev) => ({ ...prev, [f.name]: v }));
                    if (d !== undefined) setDisplay((prev) => ({ ...prev, [f.name]: d }));
                  }} />
              ))}
            </Card>
          );
        })}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  flex: { flex: 1 },
  headerBtn: { color: colors.brand, fontSize: 17, paddingHorizontal: space.md },
  save: { fontWeight: "700" },
});
