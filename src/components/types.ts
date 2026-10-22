import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";
import type { CrmRecord, Field, ObjectMeta } from "@/types.ts";

export type IconName = ComponentProps<typeof Ionicons>["name"];

export type RowProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  icon?: IconName;
  onPress?: () => void;
  last?: boolean;
};

export type ButtonProps = {
  label: string;
  onPress: () => void;
  kind?: "primary" | "secondary" | "danger";
  busy?: boolean;
  disabled?: boolean;
  icon?: IconName;
  small?: boolean;
};

export type FieldEditorProps = {
  field: Field;
  value: unknown;
  display?: string;
  error?: string;
  onChange: (value: unknown, display?: string) => void;
};

export type RecordTabProps = { meta: ObjectMeta; record: CrmRecord };
