import { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Image, Platform, ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";

type Step = "capture" | "analyzing" | "result";

type CloudInfo = {
  nom: string;
  famille: string;
  emoji: string;
  annonce: string;
  explication: string;
  anecdote: string;
  conseil: string;
};

async function imageToBase64(uri: string): Promise<{ base64: string; mediaType: string }> {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    const blob = await response.blob();
    const mediaType = blob.type || "image/jpeg";
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        resolve({ base64: dataUrl.split(",")[1], mediaType });
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } else {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: "base64" as any,
    });
    const ext = uri.split(".").pop()?.toLowerCase() ?? "jpg";
    return { base64, mediaType: ext === "png" ? "image/png" : "image/jpeg" };
  }
}

export default function PhotoScreen() {
  const router = useRouter();
  const [uri, setUri] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("capture");
  const [info, setInfo] = useState<CloudInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pick = async (camera: boolean) => {
    if (camera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== "granted") return;
      const r = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.7 });
      if (!r.canceled) await analyze(r.assets[0].uri);
    } else {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.7 });
      if (!r.canceled) await analyze(r.assets[0].uri);
    }
  };

  const analyze = async (imageUri: string) => {
    setUri(imageUri);
    setStep("analyzing");
    setError(null);
    try {
      const { base64, mediaType } = await imageToBase64(imageUri);
      const res = await fetch("/api/cloud", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mediaType }),
      });
      if (!res.ok) throw new Error(`Erreur serveur ${res.status}`);
      const data = await res.json();
      if (!data.nom) throw new Error("Réponse inattendue de l'API");
      setInfo(data);
      setStep("result");
    } catch (e) {
      setError(String(e));
      setStep("capture");
    }
  };

  const reset = () => {
    setUri(null); setInfo(null); setError(null); setStep("capture");
  };

  return (
    <LinearGradient colors={["#050D18", "#0D1B2A"]} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

          {/* Topbar */}
          <View style={s.topbar}>
            <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
              <Text style={s.backBtnText}>← Retour</Text>
            </TouchableOpacity>
            <Text style={s.title}>ZÉPHYR</Text>
            <View style={{ width: 72 }} />
          </View>

          {/* ── CAPTURE ── */}
          {step === "capture" && (
            <View style={s.section}>
              <Text style={s.h1}>Photographiez le ciel</Text>
              <Text style={s.sub}>
                Une photo suffit.{"\n"}Zéphyr identifie les nuages et prédit le temps.
              </Text>

              {error && (
                <View style={s.errorBox}>
                  <Text style={s.errorText}>⚠️ {error}</Text>
                  <Text style={s.errorSub}>Vérifiez votre connexion ou réessayez.</Text>
                </View>
              )}

              <View style={s.row}>
                <TouchableOpacity style={s.bigBtn} onPress={() => pick(true)}>
                  <Text style={s.bigBtnIcon}>📷</Text>
                  <Text style={s.bigBtnText}>Appareil photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.bigBtn} onPress={() => pick(false)}>
                  <Text style={s.bigBtnIcon}>🖼️</Text>
                  <Text style={s.bigBtnText}>Galerie</Text>
                </TouchableOpacity>
              </View>

              <View style={s.hint}>
                <Text style={s.hintText}>
                  Cadrez le ciel sur les deux tiers de l'image
                </Text>
              </View>
            </View>
          )}

          {/* ── ANALYZING ── */}
          {step === "analyzing" && (
            <View style={s.section}>
              {uri && <Image source={{ uri }} style={s.photo} resizeMode="cover" />}
              <View style={s.analyzingBox}>
                <ActivityIndicator color="rgba(91,164,207,0.8)" size="large" />
                <Text style={s.analyzingTitle}>Zéphyr observe votre ciel…</Text>
                <Text style={s.analyzingSub}>Identification des nuages en cours</Text>
              </View>
            </View>
          )}

          {/* ── RÉSULTAT ── */}
          {step === "result" && uri && info && (
            <View style={s.section}>
              <Image source={{ uri }} style={s.photo} resizeMode="cover" />

              {/* Identité */}
              <View style={s.resultHeader}>
                <Text style={s.resultEmoji}>{info.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.resultNom}>{info.nom}</Text>
                  <Text style={s.resultFamille}>{info.famille}</Text>
                </View>
              </View>

              {/* Ce que ça annonce */}
              <View style={s.card}>
                <Text style={s.cardLabel}>CE QUE ÇA ANNONCE</Text>
                <Text style={s.cardText}>{info.annonce}</Text>
              </View>

              {/* Pourquoi */}
              <View style={s.card}>
                <Text style={s.cardLabel}>POURQUOI CE NUAGE</Text>
                <Text style={s.cardText}>{info.explication}</Text>
              </View>

              {/* Anecdote */}
              <LinearGradient
                colors={["rgba(91,164,207,0.13)", "rgba(91,207,175,0.07)"]}
                style={s.anecdoteCard}
              >
                <Text style={s.anecdoteLabel}>✦  LE SAVIEZ-VOUS ?</Text>
                <Text style={s.anecdoteText}>{info.anecdote}</Text>
              </LinearGradient>

              {/* Conseil */}
              <View style={s.conseilCard}>
                <Text style={{ fontSize: 16 }}>💡</Text>
                <Text style={s.conseilText}>{info.conseil}</Text>
              </View>

              {/* Actions */}
              <View style={s.actionRow}>
                <TouchableOpacity style={s.btnPrimary} onPress={reset}>
                  <Text style={s.btnPrimaryText}>📷  Nouvelle photo</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.btnSecondary} onPress={() => router.back()}>
                  <Text style={s.btnSecondaryText}>← Accueil</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  scroll: { paddingBottom: 60 },

  topbar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingTop: 60, paddingHorizontal: 20, paddingBottom: 12,
  },
  backBtn: {
    backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)", borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  backBtnText: { color: "rgba(255,255,255,0.55)", fontSize: 13 },
  title: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 13, letterSpacing: 6, color: "rgba(255,255,255,0.6)",
  },

  section: { paddingHorizontal: 20, gap: 16, paddingTop: 8 },

  h1: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 26, fontWeight: "300", color: "rgba(255,255,255,0.9)",
    textAlign: "center", marginTop: 16,
  },
  sub: { fontSize: 14, color: "rgba(255,255,255,0.4)", lineHeight: 22, textAlign: "center" },

  errorBox: {
    backgroundColor: "rgba(220,60,40,0.12)", borderWidth: 1,
    borderColor: "rgba(220,60,40,0.3)", borderRadius: 14, padding: 14, gap: 4,
  },
  errorText: { color: "rgba(255,180,160,0.9)", fontSize: 13 },
  errorSub: { color: "rgba(255,150,130,0.6)", fontSize: 12 },

  row: { flexDirection: "row", gap: 12 },
  bigBtn: {
    flex: 1, backgroundColor: "rgba(91,164,207,0.14)", borderWidth: 1,
    borderColor: "rgba(91,164,207,0.28)", borderRadius: 20, paddingVertical: 22,
    alignItems: "center", gap: 6,
  },
  bigBtnIcon: { fontSize: 28 },
  bigBtnText: { color: "rgba(255,255,255,0.8)", fontSize: 13 },

  hint: {
    backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 12,
    padding: 12, alignItems: "center",
  },
  hintText: { fontSize: 12, color: "rgba(255,255,255,0.3)", textAlign: "center" },

  photo: {
    width: "100%", height: 220, borderRadius: 18,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.1)",
  },

  analyzingBox: { alignItems: "center", paddingVertical: 40, gap: 14 },
  analyzingTitle: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 20, color: "rgba(255,255,255,0.8)", fontWeight: "300",
  },
  analyzingSub: { fontSize: 13, color: "rgba(255,255,255,0.3)" },

  resultHeader: { flexDirection: "row", alignItems: "center", gap: 14, paddingTop: 4 },
  resultEmoji: { fontSize: 48 },
  resultNom: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 20, color: "rgba(255,255,255,0.95)",
  },
  resultFamille: {
    fontSize: 11, letterSpacing: 1.5, color: "rgba(255,255,255,0.35)",
    textTransform: "uppercase", marginTop: 4,
  },

  card: {
    backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)", borderRadius: 18, padding: 18, gap: 10,
  },
  cardLabel: { fontSize: 10, letterSpacing: 2, color: "rgba(255,255,255,0.28)" },
  cardText: { fontSize: 15, color: "rgba(255,255,255,0.82)", lineHeight: 26 },

  anecdoteCard: {
    borderWidth: 1, borderColor: "rgba(91,164,207,0.2)",
    borderRadius: 18, padding: 18, gap: 10,
  },
  anecdoteLabel: { fontSize: 10, letterSpacing: 2, color: "rgba(91,164,207,0.8)" },
  anecdoteText: { fontSize: 15, color: "rgba(255,255,255,0.78)", lineHeight: 26 },

  conseilCard: {
    backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1,
    borderStyle: "dashed", borderColor: "rgba(255,255,255,0.12)",
    borderRadius: 16, padding: 16, flexDirection: "row", gap: 10, alignItems: "flex-start",
  },
  conseilText: { flex: 1, fontSize: 13, color: "rgba(255,255,255,0.4)", lineHeight: 20 },

  actionRow: { flexDirection: "row", gap: 10 },
  btnPrimary: {
    flex: 1, backgroundColor: "rgba(91,164,207,0.2)", borderWidth: 1,
    borderColor: "rgba(91,164,207,0.35)", borderRadius: 16, padding: 16, alignItems: "center",
  },
  btnPrimaryText: { color: "rgba(255,255,255,0.9)", fontSize: 14 },
  btnSecondary: {
    flex: 1, backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)", borderRadius: 16, padding: 16, alignItems: "center",
  },
  btnSecondaryText: { color: "rgba(255,255,255,0.5)", fontSize: 14 },
});
