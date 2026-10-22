import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useSession } from "@/session.tsx";
import { Button, ErrorText, Input } from "@/components/ui.tsx";
import { colors, space } from "@/theme.ts";
import { errorMessage } from "@/format.ts";
import { COPY } from "@/copy.ts";

export default function Login() {
  const { signIn } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={st.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={st.wrap}>
        <View style={st.brand}>
          <View style={st.logo}><Ionicons name="people" size={28} color="#fff" /></View>
          <Text style={st.name}>{COPY.BRAND.NAME}</Text>
          <Text style={st.tagline}>{COPY.BRAND.TAGLINE}</Text>
        </View>
        <View style={st.form}>
          <Text style={st.title} accessibilityRole="header">{COPY.AUTH.TITLE}</Text>
          <Text style={st.sub}>{COPY.AUTH.SUBTITLE}</Text>
          <Input value={email} onChangeText={setEmail} placeholder={COPY.AUTH.EMAIL} accessibilityLabel={COPY.AUTH.EMAIL}
            autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" returnKeyType="next" />
          <Input value={password} onChangeText={setPassword} placeholder={COPY.AUTH.PASSWORD} accessibilityLabel={COPY.AUTH.PASSWORD}
            secureTextEntry textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
          <ErrorText message={error} />
          <Button label={busy ? COPY.AUTH.BUSY : COPY.AUTH.SUBMIT} onPress={submit} busy={busy} disabled={!email || !password} />
          <Text style={st.demo} selectable>{COPY.AUTH.DEMO}</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  wrap: { flex: 1, justifyContent: "center", padding: space.xl, gap: space.xl, maxWidth: 480, width: "100%", alignSelf: "center" },
  brand: { alignItems: "center", gap: space.sm },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 26, fontWeight: "800", color: colors.ink },
  tagline: { color: colors.muted, fontSize: 15, textAlign: "center" },
  form: { backgroundColor: colors.card, borderRadius: 16, padding: space.lg, gap: space.md },
  title: { fontSize: 20, fontWeight: "700", color: colors.ink },
  sub: { color: colors.muted, fontSize: 14, marginTop: -space.sm },
  demo: { color: colors.muted, fontSize: 13, textAlign: "center" },
});
