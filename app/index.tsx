import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

const PROJECTS = [
  {
    route: "/(zephyr)",
    emoji: "🌤️",
    name: "Zéphyr",
    desc: "Photographiez le ciel\npour lire la météo",
    colors: ["#050D18", "#0D1B2A"] as const,
    accent: "rgba(91,164,207,0.3)",
    border: "rgba(91,164,207,0.35)",
  },
  {
    route: "/(marees)",
    emoji: "🌊",
    name: "Marées",
    desc: "Fours à Chaux · Saint-Malo\ncoefficients & baignade",
    colors: ["#D6EDFA", "#F2F9FF"] as const,
    accent: "rgba(43,139,201,0.15)",
    border: "rgba(43,139,201,0.3)",
  },
];

export default function Selector() {
  const router = useRouter();

  return (
    <LinearGradient colors={["#080F1A", "#0D1520"]} style={s.root}>
      <Text style={s.title}>Mes projets</Text>
      <Text style={s.sub}>Choisissez une application</Text>

      <View style={s.cards}>
        {PROJECTS.map(p => (
          <TouchableOpacity
            key={p.route}
            activeOpacity={0.85}
            onPress={() => router.push(p.route as any)}
          >
            <LinearGradient colors={p.colors} style={[s.card, { borderColor: p.border }]}>
              <Text style={s.cardEmoji}>{p.emoji}</Text>
              <Text style={[s.cardName, { color: p.colors[1] === "#F2F9FF" ? "#1A3A5A" : "rgba(255,255,255,0.9)" }]}>
                {p.name}
              </Text>
              <Text style={[s.cardDesc, { color: p.colors[1] === "#F2F9FF" ? "#7AAABF" : "rgba(255,255,255,0.35)" }]}>
                {p.desc}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, paddingTop: 80, paddingHorizontal: 24 },
  title: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 28, letterSpacing: 1,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 6,
  },
  sub: { fontSize: 13, color: "rgba(255,255,255,0.25)", marginBottom: 36 },
  cards: { gap: 16 },
  card: {
    borderRadius: 24, borderWidth: 1,
    padding: 28, gap: 8,
  },
  cardEmoji: { fontSize: 40, marginBottom: 4 },
  cardName: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 22, fontWeight: "300",
  },
  cardDesc: { fontSize: 13, lineHeight: 20 },
});
