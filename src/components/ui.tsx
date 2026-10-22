import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, space } from "@/theme.ts";
import { COPY } from "@/copy.ts";
import type { ButtonProps, RowProps } from "@/components/types.ts";

export function Screen({ children, refreshing = false, onRefresh }: { children: ReactNode; refreshing?: boolean; onRefresh?: () => void }) {
  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={s.screenBody}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

export const Card = ({ children, title, right }: { children: ReactNode; title?: string; right?: ReactNode }) => (
  <View style={s.card}>
    {title ? (
      <View style={s.cardHead}>
        <Text style={s.cardTitle} accessibilityRole="header">{title}</Text>
        {right}
      </View>
    ) : null}
    {children}
  </View>
);

export function Row({ title, subtitle, meta, icon, onPress, last }: RowProps) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [s.row, !last && s.rowLine, pressed && s.pressed]}
      accessibilityRole={onPress ? "button" : undefined}>
      {icon ? <Ionicons name={icon} size={20} color={colors.brand} style={s.rowIcon} /> : null}
      <View style={s.rowText}>
        <Text style={s.rowTitle} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={s.muted} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {meta ? <Text style={s.meta}>{meta}</Text> : null}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.muted} /> : null}
    </Pressable>
  );
}

export function Button({ label, onPress, kind = "primary", busy, disabled, icon, small }: ButtonProps) {
  const fg = kind === "primary" ? "#fff" : kind === "danger" ? colors.danger : colors.brand;
  return (
    <Pressable onPress={onPress} disabled={busy || disabled} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.btn, small && s.btnSmall, s[kind], (pressed || busy || disabled) && s.dim]}>
      {busy ? <ActivityIndicator color={fg} /> : (
        <View style={s.btnInner}>
          {icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
          <Text style={[s.btnText, { color: fg }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export const Field = ({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) => (
  <View style={s.field}>
    <Text style={s.fieldLabel}>{label}</Text>
    <Text style={[s.fieldValue, onPress && s.link]} onPress={onPress} selectable>{value || COPY.COMMON.BLANK}</Text>
  </View>
);

export const Input = (props: TextInputProps & { invalid?: boolean }) => (
  <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, props.multiline && s.inputMulti, props.invalid && s.inputInvalid, props.style]} />
);

export const ErrorText = ({ message, onRetry }: { message: string | null | undefined; onRetry?: () => void }) =>
  message ? (
    <View style={s.error} accessibilityRole="alert">
      <Text style={s.errorText}>{message}</Text>
      {onRetry ? <Text style={s.link} onPress={onRetry}>{COPY.COMMON.RETRY}</Text> : null}
    </View>
  ) : null;

export const Notice = ({ message }: { message: string | null }) =>
  message ? <View style={s.notice}><Text style={s.noticeText}>{message}</Text></View> : null;

export const Empty = ({ message }: { message: string }) => <Text style={[s.muted, s.empty]}>{message}</Text>;

export const Loading = () => <ActivityIndicator style={s.loading} color={colors.brand} />;

export function Chips<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: o.value === value }}
          style={[s.chip, o.value === value && s.chipOn]}>
          <Text style={[s.chipText, o.value === value && s.chipTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenBody: { padding: space.lg, gap: space.md, paddingBottom: space.xl * 2 },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: space.lg, gap: space.sm, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: space.md, gap: space.sm, minHeight: 48 },
  rowLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
  rowIcon: { width: 24 },
  rowText: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 16, color: colors.ink, fontWeight: "500" },
  pressed: { opacity: 0.6 },
  muted: { color: colors.muted, fontSize: 14 },
  meta: { color: colors.muted, fontSize: 13 },
  btn: { borderRadius: 10, paddingVertical: space.md, paddingHorizontal: space.lg, alignItems: "center", justifyContent: "center", minHeight: 44 },
  btnSmall: { paddingVertical: space.sm, paddingHorizontal: space.md, minHeight: 36 },
  btnInner: { flexDirection: "row", alignItems: "center", gap: 6 },
  btnText: { fontWeight: "600", fontSize: 15 },
  primary: { backgroundColor: colors.brand },
  secondary: { backgroundColor: colors.brandSoft },
  danger: { backgroundColor: colors.dangerSoft },
  dim: { opacity: 0.6 },
  field: { paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line, gap: 2 },
  fieldLabel: { fontSize: 12, color: colors.muted, textTransform: "uppercase", letterSpacing: 0.4 },
  fieldValue: { fontSize: 16, color: colors.ink },
  link: { color: colors.brand, fontWeight: "600" },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: space.md, paddingVertical: 10, fontSize: 16, color: colors.ink, backgroundColor: "#fff" },
  inputMulti: { minHeight: 88, textAlignVertical: "top" },
  inputInvalid: { borderColor: colors.danger },
  error: { backgroundColor: colors.dangerSoft, borderRadius: 10, padding: space.md, gap: space.xs },
  errorText: { color: colors.danger, fontSize: 14 },
  notice: { backgroundColor: colors.brandSoft, borderRadius: 10, padding: space.md },
  noticeText: { color: colors.brand, fontSize: 14, fontWeight: "600" },
  empty: { paddingVertical: space.md },
  loading: { marginTop: space.xl },
  chips: { gap: space.sm, paddingVertical: space.xs },
  chip: { paddingHorizontal: space.md, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { color: colors.ink, fontSize: 14, fontWeight: "500" },
  chipTextOn: { color: "#fff" },
});
