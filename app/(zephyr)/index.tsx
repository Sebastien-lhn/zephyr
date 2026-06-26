import { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";

type Weather = {
  temp: number;
  windspeed: number;
  weathercode: number;
};

const SKY: Record<number, { label: string; emoji: string }> = {
  0:  { label: "Ciel dégagé",            emoji: "☀️"  },
  1:  { label: "Peu nuageux",             emoji: "🌤️"  },
  2:  { label: "Partiellement nuageux",   emoji: "⛅"  },
  3:  { label: "Couvert",                 emoji: "☁️"  },
  45: { label: "Brumeux",                 emoji: "🌫️"  },
  48: { label: "Brouillard givrant",      emoji: "🌫️"  },
  51: { label: "Bruine légère",           emoji: "🌦️"  },
  61: { label: "Pluie légère",            emoji: "🌧️"  },
  63: { label: "Pluie modérée",           emoji: "🌧️"  },
  65: { label: "Pluie forte",             emoji: "🌧️"  },
  71: { label: "Neige légère",            emoji: "🌨️"  },
  80: { label: "Averses",                 emoji: "🌦️"  },
  95: { label: "Orage",                   emoji: "⛈️"  },
  99: { label: "Orage avec grêle",        emoji: "⛈️"  },
};

function getSky(code: number) {
  return SKY[code] ?? SKY[Math.floor(code / 10) * 10] ?? { label: "Variable", emoji: "🌡️" };
}

function timeLabel() {
  const h = new Date().getHours();
  if (h < 6)  return "nuit";
  if (h < 12) return "matin";
  if (h < 18) return "après-midi";
  return "soirée";
}

export default function HomeScreen() {
  const router = useRouter();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=48.85&longitude=2.35" +
      "&current=temperature_2m,windspeed_10m,weathercode&timezone=Europe%2FParis&forecast_days=1"
    )
      .then(r => r.json())
      .then(d => setWeather({
        temp: Math.round(d.current.temperature_2m),
        windspeed: Math.round(d.current.windspeed_10m),
        weathercode: d.current.weathercode,
      }))
      .catch(() => setWeather({ temp: 18, windspeed: 12, weathercode: 2 }))
      .finally(() => setLoading(false));
  }, []);

  const sky = weather ? getSky(weather.weathercode) : null;

  return (
    <LinearGradient colors={["#050D18", "#0A1628", "#0D1B2A"]} style={{ flex: 1 }}>

      {/* En-tête */}
      <View style={s.header}>
        <Text style={s.appName}>ZÉPHYR</Text>
        <Text style={s.tagline}>Lisez le ciel, une photo à la fois</Text>
      </View>

      {/* Conditions actuelles */}
      <View style={s.weatherCard}>
        {loading ? (
          <ActivityIndicator color="rgba(91,164,207,0.6)" />
        ) : weather && sky ? (
          <>
            <Text style={s.weatherEmoji}>{sky.emoji}</Text>
            <Text style={s.weatherLabel}>{sky.label}</Text>
            <Text style={s.weatherTemp}>{weather.temp}°</Text>
            <Text style={s.weatherSub}>
              {timeLabel()} · vent {weather.windspeed} km/h
            </Text>
          </>
        ) : null}
      </View>

      {/* CTA principal */}
      <View style={s.ctaZone}>
        <Text style={s.ctaHint}>
          Pointez votre appareil vers le ciel
        </Text>
        <TouchableOpacity
          style={s.ctaBtn}
          onPress={() => router.push("/photo")}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={["rgba(91,164,207,0.28)", "rgba(91,164,207,0.14)"]}
            style={s.ctaBtnInner}
          >
            <Text style={s.ctaBtnIcon}>📷</Text>
            <Text style={s.ctaBtnText}>Identifier les nuages</Text>
            <Text style={s.ctaBtnArrow}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Famille de nuages en bas */}
      <View style={s.clouds}>
        <Text style={s.cloudsTitle}>Nuages courants</Text>
        <View style={s.cloudRow}>
          {[
            { e: "⛅", n: "Cumulus" },
            { e: "☁️", n: "Stratus" },
            { e: "🌧️", n: "Nimbus" },
            { e: "⛈️", n: "Cumulo-nimbus" },
          ].map(c => (
            <TouchableOpacity
              key={c.n}
              style={s.cloudChip}
              onPress={() => router.push("/photo")}
            >
              <Text style={s.cloudChipEmoji}>{c.e}</Text>
              <Text style={s.cloudChipName}>{c.n}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

    </LinearGradient>
  );
}

const s = StyleSheet.create({
  header: {
    paddingTop: 70,
    paddingHorizontal: 28,
    paddingBottom: 8,
  },
  appName: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 32,
    letterSpacing: 10,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 6,
  },
  tagline: {
    fontSize: 13,
    color: "rgba(255,255,255,0.3)",
    letterSpacing: 0.4,
  },

  weatherCard: {
    marginHorizontal: 20,
    marginTop: 28,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(91,164,207,0.18)",
    borderRadius: 24,
    paddingVertical: 28,
    alignItems: "center",
    gap: 4,
  },
  weatherEmoji: { fontSize: 48, marginBottom: 4 },
  weatherLabel: {
    fontSize: 15,
    color: "rgba(255,255,255,0.55)",
    letterSpacing: 0.5,
  },
  weatherTemp: {
    fontFamily: Platform.OS === "ios" ? "Georgia" : "serif",
    fontSize: 64,
    fontWeight: "300",
    color: "rgba(255,255,255,0.9)",
    lineHeight: 72,
    marginTop: 4,
  },
  weatherSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.25)",
    letterSpacing: 0.5,
    marginTop: 4,
  },

  ctaZone: {
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 10,
  },
  ctaHint: {
    fontSize: 12,
    color: "rgba(255,255,255,0.2)",
    textAlign: "center",
    letterSpacing: 0.5,
  },
  ctaBtn: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(91,164,207,0.35)",
    overflow: "hidden",
  },
  ctaBtnInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 24,
    gap: 14,
  },
  ctaBtnIcon: { fontSize: 26 },
  ctaBtnText: {
    flex: 1,
    fontSize: 17,
    color: "rgba(255,255,255,0.85)",
    letterSpacing: 0.3,
  },
  ctaBtnArrow: {
    fontSize: 20,
    color: "rgba(91,164,207,0.7)",
  },

  clouds: {
    paddingHorizontal: 20,
    marginTop: 32,
    gap: 12,
  },
  cloudsTitle: {
    fontSize: 10,
    letterSpacing: 2.5,
    color: "rgba(255,255,255,0.2)",
    textTransform: "uppercase",
  },
  cloudRow: {
    flexDirection: "row",
    gap: 8,
  },
  cloudChip: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    gap: 4,
  },
  cloudChipEmoji: { fontSize: 20 },
  cloudChipName: {
    fontSize: 9,
    color: "rgba(255,255,255,0.3)",
    textAlign: "center",
    letterSpacing: 0.3,
  },
});
