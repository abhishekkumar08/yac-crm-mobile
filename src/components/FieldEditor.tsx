import { useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View, type KeyboardTypeOptions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "@/api.ts";
import { useDebounced, useLoad } from "@/hooks.ts";
import { Input, Row, s } from "@/components/ui.tsx";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { FieldEditorProps } from "@/components/types.ts";

const KEYBOARD: Record<string, KeyboardTypeOptions> = {
  currency: "decimal-pad", number: "decimal-pad", percent: "decimal-pad", email: "email-address", phone: "phone-pad",
  url: "url", date: "numbers-and-punctuation", datetime: "numbers-and-punctuation",
};
const HINT: Record<string, string> = { date: COPY.EDIT.DATE_HINT, datetime: COPY.EDIT.DATETIME_HINT };

export function FieldEditor({ field, value, display, error, onChange }: FieldEditorProps) {
  return (
    <View style={st.wrap}>
      <Text style={s.fieldLabel}>{field.label}{field.required ? <Text style={st.req}>{` · ${COPY.EDIT.REQUIRED}`}</Text> : null}</Text>
      <Control field={field} value={value} display={display} error={error} onChange={onChange} />
      {error ? <Text style={st.err} accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}

function Control({ field, value, display, error, onChange }: FieldEditorProps) {
  if (field.type === "checkbox") {
    return <Switch value={Boolean(value)} onValueChange={onChange} accessibilityLabel={field.label} trackColor={{ true: colors.brand }} />;
  }
  if (field.type === "picklist") return <Picklist options={field.picklist ?? []} value={String(value ?? "")} invalid={Boolean(error)} label={field.label} onChange={onChange} />;
  if (field.type === "lookup") return <Lookup targets={field.referenceTo ?? "*"} display={display ?? ""} invalid={Boolean(error)} label={field.label} onChange={onChange} />;
  return (
    <Input value={String(value ?? "")} onChangeText={onChange} invalid={Boolean(error)} accessibilityLabel={field.label}
      multiline={field.type === "textarea"} keyboardType={KEYBOARD[field.type] ?? "default"} placeholder={HINT[field.type]}
      autoCapitalize={["email", "url"].includes(field.type) ? "none" : "sentences"} />
  );
}

function Picklist({ options, value, invalid, label, onChange }: { options: string[]; value: string; invalid: boolean; label: string; onChange: (v: unknown) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} style={[s.input, st.select, invalid && s.inputInvalid]} accessibilityRole="button" accessibilityLabel={label}>
        <Text style={value ? st.value : st.placeholder}>{value || COPY.EDIT.SELECT}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.muted} />
      </Pressable>
      {open ? (
        <View style={st.menu}>
          {["", ...options].map((o, i, all) => (
            <Pressable key={o || "none"} onPress={() => { onChange(o); setOpen(false); }} style={[st.option, i < all.length - 1 && s.rowLine]}
              accessibilityRole="menuitem" accessibilityState={{ selected: o === value }}>
              <Text style={o ? st.value : st.placeholder}>{o || COPY.COMMON.NONE}</Text>
              {o === value ? <Ionicons name="checkmark" size={18} color={colors.brand} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Lookup({ targets, display, invalid, label, onChange }: { targets: string; display: string; invalid: boolean; label: string; onChange: (v: unknown, d?: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const query = useDebounced(q.trim());
  const results = useLoad(() => (open ? api.lookup(targets, query) : Promise.resolve([])), [open, targets, query]);
  return (
    <View>
      <View style={[s.input, st.select, invalid && s.inputInvalid]}>
        <Pressable onPress={() => setOpen(!open)} style={st.lookupOpen} accessibilityRole="button" accessibilityLabel={label}>
          <Text style={display ? st.value : st.placeholder} numberOfLines={1}>{display || COPY.EDIT.SELECT}</Text>
        </Pressable>
        {display ? (
          <Pressable onPress={() => onChange("", "")} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${COPY.COMMON.CLEAR} ${label}`}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : <Ionicons name="search" size={16} color={colors.muted} />}
      </View>
      {open ? (
        <View style={st.menu}>
          <View style={st.search}>
            <Input value={q} onChangeText={setQ} placeholder={COPY.EDIT.LOOKUP_SEARCH} autoFocus autoCorrect={false} accessibilityLabel={COPY.COMMON.SEARCH} />
          </View>
          {(results.data ?? []).map((r, i, all) => (
            <View key={r.id} style={st.result}>
              <Row title={r.name} subtitle={r.label} last={i === all.length - 1} onPress={() => { onChange(r.id, r.name); setOpen(false); setQ(""); }} />
            </View>
          ))}
          {results.error ? <Text style={st.err}>{results.error}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { gap: 6 },
  req: { color: colors.danger, textTransform: "none" },
  err: { color: colors.danger, fontSize: 13 },
  select: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  lookupOpen: { flex: 1, alignSelf: "stretch", justifyContent: "center" },
  value: { fontSize: 16, color: colors.ink, flex: 1 },
  placeholder: { fontSize: 16, color: colors.muted, flex: 1 },
  menu: { marginTop: space.xs, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, overflow: "hidden" },
  option: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.md, minHeight: 44 },
  search: { padding: space.sm },
  result: { paddingHorizontal: space.md },
});
