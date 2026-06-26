import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, ScrollView, Pressable, Modal, StyleSheet,
  useWindowDimensions, StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Svg, { Polygon } from "react-native-svg";

import TideWave from "@/components/marees/TideWave";
import TideClock from "@/components/marees/TideClock";
import WindCompass from "@/components/marees/WindCompass";
import { CALENDRIER, SEUIL } from "@/data/marees/shom2026";
import { todayKey, sineTide, findCrossings, toMin, getTideData, getWindDirLabel, coefColor } from "@/hooks/marees/useTide";
import { useWeather, SKY_EMOJI, skyLabel } from "@/hooks/marees/useWeather";

const BLUE = "#1A6A9A", CYAN = "#2B8BC9", MUTED = "#7AAABF", TEXT = "#1A3A5A";
const BORDER = "rgba(43,139,201,0.15)", GREEN = "#1E8A5A", RED = "#C03030";

function card(extra?: object) {
  return { backgroundColor: "rgba(255,255,255,0.85)" as const, borderRadius: 18, borderWidth: 1, borderColor: BORDER, marginBottom: 12, ...extra };
}

function IconBtn({ emoji, label, onPress, active, danger, success }: { emoji: string; label: string; onPress: () => void; active?: boolean; danger?: boolean; success?: boolean }) {
  const col = danger ? RED : success ? GREEN : active ? "#1A6A9A" : "#5A90B8";
  return (
    <Pressable onPress={onPress} style={[s.iconBtn, { backgroundColor: active ? "rgba(43,139,201,0.12)" : danger ? "rgba(200,60,40,0.08)" : success ? "rgba(40,160,100,0.08)" : "rgba(43,139,201,0.06)", borderColor: active ? "rgba(43,139,201,0.35)" : danger ? "rgba(200,60,40,0.25)" : success ? "rgba(40,160,100,0.25)" : "rgba(43,139,201,0.18)" }]}>
      <Text style={{ fontSize: 18 }}>{emoji}</Text>
      <Text style={[s.iconLabel, { color: col, fontWeight: active ? "600" : "400" }]}>{label}</Text>
    </Pressable>
  );
}

function Panel({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.overlay} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 24 }]}>
        <View style={s.sheetHandle} />
        <View style={s.sheetHeader}>
          <Text style={s.sheetTitle}>{title}</Text>
          <Pressable onPress={onClose} style={s.closeBtn}><Text style={{ color: "#5A90B8", fontSize: 18, lineHeight: 20 }}>×</Text></Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

function StatBox({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <View style={s.statBox}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, color ? { color } : {}]}>{value}</Text>
      {sub && <Text style={s.statSub}>{sub}</Text>}
    </View>
  );
}

function MiniCard({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={[s.miniCard, { flex: 1 }]}>
      <Text style={s.miniCardLabel}>{label}</Text>
      <Text style={[s.miniCardValue, color ? { color } : {}]}>{value}</Text>
    </View>
  );
}

export default function MareesScreen() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.min(width, 430);
  const router = useRouter();

  const [now, setNow] = useState(new Date());
  const [panel, setPanel] = useState<string | null>(null);
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const { weather, seaTemp } = useWeather();

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const { marees, marnage, coefMax } = getTideData(todayKey());
  const maxPM = marees.length ? Math.max(...marees.filter(m => m.type === "PM").map(m => m.haut)) : 0;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const curH = marees.length ? sineTide(nowMin, marees) : 6;
  const rising = curH > sineTide(Math.max(0, nowMin - 20), marees);
  const baignadeOk = marnage < SEUIL;
  const crossings = marees.length ? findCrossings(marees) : [];
  const nextPM = marees.find(m => m.type === "PM" && toMin(m.h) > nowMin) ?? marees.filter(m => m.type === "PM").at(-1);
  const nextBM = marees.find(m => m.type === "BM" && toMin(m.h) > nowMin) ?? marees.filter(m => m.type === "BM").at(-1);
  const meteoEmoji = weather ? (SKY_EMOJI[weather.code] ?? SKY_EMOJI[Math.floor(weather.code / 10) * 10] ?? "🌡️") : "🌡️";

  const idx = Math.floor(now.getHours() / 6) % 4;
  const fallbackOk = ["L'estran se donne à fond — les palourdes sous les pierres plates n'attendent que vous, et le rocher Bizeux est dégagé jusqu'aux pieds de la Vierge.","Basse mer généreuse. Les ormeaux collés sous les roches à gauche des escaliers — c'est l'heure des Malouins, pas des touristes.","Marnage raisonnable, baignade possible. Le courant tire vers Dinard — ne nagez pas vers Bizeux.","Le banc de sable vers Dinard apparaît. On voit la Vierge de Bizeux perchée sur son rocher, l'air satisfait."];
  const fallbackInterdit = [`Les escaliers de gauche commencent à se noyer. Entre la plage et le barrage de la Rance, ça tire fort — la rue de l'Enfer porte bien son nom.`,`${marnage.toFixed(2)}m de marnage — le courant entre ici et le barrage pourrait vous envoyer à Dinard sans billet. Admirez depuis la dune.`,`Coef ${coefMax} — le rocher Bizeux disparaît jusqu'à mi-corps, même la Vierge a les pieds mouillés. Baignade interdite.`,`La rue de l'Enfer à droite doit son nom à des jours comme aujourd'hui. La mer aux Fours à Chaux n'est pas en humeur de plaisanter.`];
  const fallbackText = baignadeOk ? fallbackOk[idx] : fallbackInterdit[idx];

  const fetchAI = useCallback(async () => {
    if (!weather || !marees.length) return;
    setAiLoading(true);
    const sky: Record<number, string> = { 0: "grand soleil", 1: "peu nuageux", 2: "partiellement nuageux", 3: "nuageux", 61: "pluvieux", 80: "averses" };
    const ciel = sky[weather.code] ?? sky[Math.floor(weather.code / 10) * 10] ?? "variable";
    const prompt = `Tu es Malo, pêcheur malouin de 70 ans, habitant rue de l'Enfer, aux Fours à Chaux tous les matins depuis 50 ans.\n\nCONDITIONS : marnage ${marnage.toFixed(2)}m, baignade ${baignadeOk ? "POSSIBLE" : "INTERDITE"}, eau ${seaTemp}°C, air ${weather.air}°C, vent ${weather.vent}km/h du ${getWindDirLabel(weather.ventDir)}, ${ciel}, coef ${coefMax}.\n\nRÈGLE : 2 phrases MAXIMUM. Commence DIRECTEMENT par l'action. Jamais "Aujourd'hui", "Bonjour".\n\n${marnage < 3 ? "Marnage <3m : pêche à pied, palourdes, ormeaux, étrilles, Bizeux dégagé." : marnage < 5 ? "Marnage 3-5m : bonne pêche, banc de sable vers Dinard." : marnage < 6.5 ? "Marnage 5-6.5m : baignade OK, courant vers barrage." : "Marnage >6.5m INTERDIT : escaliers noyés, courant violent."}\n\nHumour breton sec, authentique.`;
    try {
      const r = await fetch("/api/malo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const d = await r.json();
      setAiText(d.text || fallbackText);
    } catch { setAiText(fallbackText); }
    setAiLoading(false);
  }, [weather, marees, marnage, baignadeOk, seaTemp, coefMax, fallbackText]);

  useEffect(() => { if (weather && marees.length) fetchAI(); }, [weather]); // eslint-disable-line

  const open = (name: string) => setPanel(p => p === name ? null : name);

  return (
    <LinearGradient colors={["#D6EDFA", "#E8F5FD", "#F2F9FF"]} locations={[0, 0.4, 1]} style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ maxWidth: 430, alignSelf: "center", width: "100%", paddingBottom: 40 }} showsVerticalScrollIndicator={false}>

          {/* ── HERO ── */}
          <View style={{ paddingHorizontal: 22, paddingTop: 20, position: "relative" }}>
            <Pressable onPress={() => router.back()} style={s.backBtn}>
              <Text style={s.backBtnText}>← Projets</Text>
            </Pressable>
            <Text style={[s.badge, { color: baignadeOk ? GREEN : RED }]}>{baignadeOk ? "🏊 Baignade possible" : "🚫 Baignade interdite"}</Text>
            <Text style={s.lieu}>Saint-Malo · Fours à Chaux</Text>
            <Text style={s.date}>{now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</Text>

            <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10, marginBottom: 4 }}>
              <Text style={s.hauteur}>{curH.toFixed(1)}</Text>
              <View style={{ paddingBottom: 12, alignItems: "center", gap: 4 }}>
                <Text style={{ color: MUTED, fontSize: 15 }}>m</Text>
                <Svg width={18} height={18} viewBox="0 0 18 18">
                  {rising ? <Polygon points="9,1 17,15 1,15" fill={GREEN} /> : <Polygon points="9,17 17,3 1,3" fill={RED} />}
                </Svg>
              </View>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              <Text style={[s.statut, { color: rising ? GREEN : RED }]}>{rising ? "La mer monte" : "La mer descend"}</Text>
              <Text style={{ color: MUTED }}>·</Text>
              {coefMax !== null && <Text style={s.coefText}>coef. <Text style={{ color: BLUE, fontWeight: "700" }}>{coefMax}</Text></Text>}
              <Text style={{ color: MUTED }}>·</Text>
              <Text style={s.coefText}>{meteoEmoji} {weather?.air ?? 19}°C</Text>
            </View>

            {marees.length > 0 && <TideWave marees={marees} nowMin={nowMin} curH={curH} compact width={contentWidth - 44} />}

            <View style={{ flexDirection: "row", gap: 24, marginTop: 12, paddingBottom: 16 }}>
              {[{ label: "Pleine mer", m: nextPM, color: CYAN }, { label: "Basse mer", m: nextBM, color: MUTED }].map(({ label, m, color }) => (
                <View key={label}>
                  <Text style={s.tideLabel}>{label}</Text>
                  <Text><Text style={[s.tideTime, { color }]}>{m?.h}</Text><Text style={s.tideHaut}> {m?.haut}m</Text>{m?.coef != null && <Text style={s.tideCoef}> coef {m.coef}</Text>}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ paddingHorizontal: 14 }}>
            {/* ── ICÔNES ── */}
            <View style={s.iconRow}>
              <IconBtn emoji="📅" label="Horaires"   active={panel==="horaires"}  onPress={() => open("horaires")} />
              <IconBtn emoji="〰️" label="Courbe"     active={panel==="courbe"}    onPress={() => open("courbe")} />
              <IconBtn emoji={baignadeOk?"🏊":"🚫"} label="Baignade" active={panel==="baignade"} danger={!baignadeOk} success={baignadeOk} onPress={() => open("baignade")} />
              <IconBtn emoji="🗓️" label="Calendrier" active={panel==="mois"}      onPress={() => open("mois")} />
              <IconBtn emoji="💨" label="Météo"       active={panel==="meteo"}     onPress={() => open("meteo")} />
            </View>

            {/* ── STATS ── */}
            <View style={[card({ padding: 14 }), { flexDirection: "row" as const }]}>
              <StatBox label="Marnage" value={`${marnage.toFixed(2)} m`} />
              <View style={s.divider} />
              <StatBox label="Mer" value={`${seaTemp}°C`} color={seaTemp >= 17 ? "#C07020" : CYAN} />
              <View style={s.divider} />
              <StatBox label="Air" value={`${weather?.air ?? 19}°C`} />
              <View style={s.divider} />
              <StatBox label="Vent" value={`${weather?.vent ?? 18}km/h`} sub={getWindDirLabel(weather?.ventDir ?? 200)} />
            </View>

            {/* ── HORLOGE ── */}
            <View style={card({ padding: 16, flexDirection: "row" as const, alignItems: "center" as const, gap: 16 })}>
              <View style={{ alignItems: "center" }}>
                <Text style={s.clockLabel}>Marée</Text>
                {marees.length > 0 && <TideClock marees={marees} nowMin={nowMin} coef={coefMax} />}
              </View>
              <View style={s.divider} />
              <View style={{ flex: 1 }}>
                <Text style={s.clockLabel}>Ciel & soleil</Text>
                <Text style={s.sunRow}>🌅 <Text style={s.sunTime}>06h06</Text></Text>
                <Text style={s.sunRow}>🌇 <Text style={s.sunTime}>22h10</Text></Text>
                <Text style={{ fontFamily: "System", fontSize: 13, color: MUTED, marginTop: 8 }}>{meteoEmoji} {weather ? skyLabel(weather.code) : "Chargement…"}</Text>
              </View>
            </View>

            {/* ── MALO ── */}
            <Pressable onPress={() => open("malo")} style={card({ padding: 16, backgroundColor: baignadeOk ? "rgba(220,245,232,0.9)" : "rgba(255,232,228,0.9)", borderColor: baignadeOk ? "rgba(40,160,100,0.2)" : "rgba(200,60,40,0.2)" })}>
              <Text style={[s.maloHeader, { color: baignadeOk ? "#1A6A3A" : "#A03020" }]}>⚓ Malo — gardien des Fours à Chaux</Text>
              {aiLoading
                ? <Text style={s.maloLoading}>Malo réfléchit sur son banc de granit…</Text>
                : <Text style={s.maloText} numberOfLines={3}>{aiText || fallbackText}</Text>}
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* ── PANELS ── */}
      <Panel open={panel === "horaires"} onClose={() => setPanel(null)} title="Horaires du jour">
        {marees.map((m, i) => {
          const isPM = m.type === "PM", isPast = toMin(m.h) < nowMin;
          const delta = i > 0 ? Math.abs(m.haut - marees[i-1].haut).toFixed(2) : null;
          return (
            <View key={i} style={[s.horaire, { opacity: isPast ? 0.35 : 1, borderBottomWidth: i < marees.length - 1 ? 1 : 0, borderBottomColor: BORDER }]}>
              <View style={[s.horaireBadge, { backgroundColor: isPM ? "rgba(43,139,201,0.12)" : "rgba(43,139,201,0.05)", borderColor: isPM ? "rgba(43,139,201,0.35)" : BORDER }]}>
                <Text style={[s.horaireType, { color: isPM ? CYAN : MUTED }]}>{m.type}</Text>
                {m.coef != null && <Text style={{ fontFamily: "System", fontSize: 10, color: BLUE }}>{m.coef}</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, color: TEXT }}>{isPM ? "Pleine mer" : "Basse mer"}</Text>
                <Text style={{ color: MUTED, fontSize: 12, marginTop: 2 }}>{m.h}{delta ? ` · Δ ${delta}m` : ""}</Text>
              </View>
              <Text style={[s.horaireHaut, { color: isPM ? CYAN : MUTED, fontSize: isPM ? 28 : 22 }]}>{m.haut.toFixed(2)}<Text style={{ fontSize: 13, color: MUTED }}> m</Text></Text>
            </View>
          );
        })}
      </Panel>

      <Panel open={panel === "courbe"} onClose={() => setPanel(null)} title="Courbe des marées">
        {marees.length > 0 && <>
          <TideWave marees={marees} nowMin={nowMin} curH={curH} width={contentWidth - 40} />
          <View style={{ marginTop: 14, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            <Text style={{ color: MUTED, fontSize: 11, width: "100%", marginBottom: 2 }}>Passages du seuil 6,50 m</Text>
            {crossings.map((c, i) => (
              <View key={i} style={[s.crossing, { backgroundColor: c.rising ? "rgba(40,160,100,0.1)" : "rgba(200,80,60,0.1)", borderColor: c.rising ? "rgba(40,160,100,0.3)" : "rgba(200,80,60,0.3)" }]}>
                <Text style={{ color: c.rising ? "#1A7050" : "#C04030", fontSize: 12, fontWeight: "600" }}>{c.rising ? "↑" : "↓"} {c.time}</Text>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
            <MiniCard label="PM max" value={`${maxPM} m`} />
            <MiniCard label="Marnage" value={`${marnage.toFixed(2)} m`} />
            <MiniCard label="Coef max" value={`${coefMax ?? "-"}`} />
          </View>
        </>}
      </Panel>

      <Panel open={panel === "baignade"} onClose={() => setPanel(null)} title="Plage des Fours à Chaux">
        <View style={{ alignItems: "center", paddingVertical: 16 }}>
          <Text style={{ fontSize: 48, marginBottom: 10 }}>{baignadeOk ? "🏊" : "🚫"}</Text>
          <Text style={{ fontFamily: "System", fontSize: 16, fontWeight: "700", color: baignadeOk ? GREEN : RED, marginBottom: 10 }}>Baignade {baignadeOk ? "autorisée" : "interdite"}</Text>
          <Text style={{ fontFamily: "System", fontSize: 13, color: MUTED, lineHeight: 22, textAlign: "center", maxWidth: 300 }}>{baignadeOk ? `Marnage ${marnage.toFixed(2)} m < seuil 6,50 m. Courants modérés vers Dinard.` : `Marnage ${marnage.toFixed(2)} m > seuil 6,50 m. Courants violents entre la plage et le barrage de la Rance.`}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <MiniCard label="Seuil" value="6,50 m" color={RED} />
          <MiniCard label="Marnage" value={`${marnage.toFixed(2)} m`} color={baignadeOk ? GREEN : RED} />
          <MiniCard label="Eau" value={`${seaTemp}°C`} color={CYAN} />
        </View>
      </Panel>

      <Panel open={panel === "mois"} onClose={() => setPanel(null)} title="Calendrier des marées 2026">
        <Text style={{ fontFamily: "System", fontSize: 12, color: MUTED, marginBottom: 16, lineHeight: 20 }}>
          Coefficients en <Text style={{ color: "#D03030", fontWeight: "700" }}>rouge</Text> = grandes marées ≥ 95.
        </Text>
        {Object.entries(CALENDRIER).map(([mois, jours]) => (
          <View key={mois} style={{ marginBottom: 20 }}>
            <Text style={s.moisTitle}>{mois}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {jours.map(({ jour, coef }) => (
                <View key={jour} style={[s.coefBadge, { backgroundColor: coef>=95?"rgba(210,50,30,0.08)":coef>=80?"rgba(220,120,30,0.07)":"rgba(43,139,201,0.06)", borderColor: coef>=95?"rgba(210,50,30,0.3)":coef>=80?"rgba(220,120,30,0.25)":"rgba(43,139,201,0.15)" }]}>
                  <Text style={{ fontFamily: "System", fontSize: 10, color: MUTED }}>{jour}</Text>
                  <Text style={{ fontFamily: "System", fontSize: 14, fontWeight: "700", color: coefColor(coef) }}>{coef}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </Panel>

      <Panel open={panel === "meteo"} onClose={() => setPanel(null)} title={`Conditions ${meteoEmoji}`}>
        {weather && <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
            {[{ l:"Air",v:`${weather.air}°C`,icon:"🌡️"},{ l:"Mer",v:`${seaTemp}°C`,icon:"🌊"},{ l:"Vent",v:`${weather.vent} km/h`,icon:"💨"},{ l:"Direction",v:getWindDirLabel(weather.ventDir),icon:"🧭"}].map(({ l, v, icon }) => (
              <View key={l} style={[s.meteoCard, { width: "47%" }]}>
                <Text style={s.meteoCardLabel}>{icon} {l}</Text>
                <Text style={s.meteoCardValue}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={[s.meteoCard, { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 12 }]}>
            <WindCompass deg={weather.ventDir} size={50} />
            <View>
              <Text style={s.meteoCardLabel}>Direction du vent</Text>
              <Text style={[s.meteoCardValue, { fontSize: 16 }]}>Du {getWindDirLabel(weather.ventDir)}</Text>
              <Text style={{ color: MUTED, fontSize: 12, marginTop: 2 }}>{weather.vent} km/h</Text>
            </View>
          </View>
          <View style={s.meteoCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={s.meteoCardLabel}>🌊 Température de la mer</Text>
              <Text style={{ fontFamily: "System", fontSize: 13, fontWeight: "700", color: CYAN }}>{seaTemp}°C</Text>
            </View>
            <View style={{ height: 5, backgroundColor: "rgba(43,139,201,0.1)", borderRadius: 4, overflow: "hidden" }}>
              <View style={{ height: "100%", width: `${Math.min(100, ((seaTemp - 8) / 14) * 100)}%` as any, backgroundColor: "#2B8BC9", borderRadius: 4 }} />
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 5 }}>
              <Text style={{ fontSize: 10, color: MUTED }}>8°C</Text>
              <Text style={{ fontSize: 11, color: MUTED, fontStyle: "italic" }}>{seaTemp<14?"🥶 Froide":seaTemp<16?"🌊 Fraîche":seaTemp<18?"😌 Tempérée":"🔥 Agréable"}</Text>
              <Text style={{ fontSize: 10, color: MUTED }}>22°C</Text>
            </View>
          </View>
        </>}
      </Panel>

      <Panel open={panel === "malo"} onClose={() => setPanel(null)} title="⚓ Malo, gardien des Fours à Chaux">
        <View style={{ paddingVertical: 8, minHeight: 100 }}>
          {aiLoading
            ? <Text style={s.maloLoading}>Malo réfléchit sur son banc de granit…</Text>
            : <Text style={[s.maloText, { fontSize: 15, lineHeight: 28 }]}>{aiText || fallbackText}</Text>}
        </View>
        <Pressable onPress={fetchAI} disabled={aiLoading} style={s.maloRefresh}>
          <Text style={{ fontFamily: "System", fontSize: 13, color: CYAN, fontWeight: "600", letterSpacing: 0.5 }}>{aiLoading ? "Navigation en cours…" : "Nouveau commentaire de Malo"}</Text>
        </Pressable>
      </Panel>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  backBtn: { marginBottom: 16, alignSelf: "flex-start", backgroundColor: "rgba(43,139,201,0.08)", borderWidth: 1, borderColor: BORDER, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  backBtnText: { fontFamily: "System", fontSize: 12, color: BLUE },
  badge: { position: "absolute", top: 20, right: 22, fontFamily: "System", fontSize: 11, fontWeight: "500" },
  lieu: { fontFamily: "System", fontSize: 11, color: MUTED, letterSpacing: 2, textTransform: "uppercase", marginBottom: 2 },
  date: { fontFamily: "System", fontSize: 12, color: MUTED, marginBottom: 20 },
  hauteur: { fontSize: 80, fontWeight: "300", lineHeight: 80, color: CYAN, fontFamily: "System", letterSpacing: -1 },
  statut: { fontFamily: "System", fontSize: 13, fontWeight: "600" },
  coefText: { fontFamily: "System", fontSize: 12, color: MUTED },
  tideLabel: { fontFamily: "System", fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 2 },
  tideTime: { fontFamily: "System", fontSize: 16, fontWeight: "600" },
  tideHaut: { fontFamily: "System", fontSize: 13, color: MUTED },
  tideCoef: { fontFamily: "System", fontSize: 11, color: MUTED },
  iconRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  iconBtn: { flex: 1, alignItems: "center", gap: 5, borderWidth: 1, borderRadius: 14, paddingVertical: 11, paddingHorizontal: 4 },
  iconLabel: { fontFamily: "System", fontSize: 9, letterSpacing: 0.5, textTransform: "uppercase", textAlign: "center", lineHeight: 13 },
  statBox: { flex: 1, alignItems: "center", paddingHorizontal: 4 },
  statLabel: { fontFamily: "System", fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  statValue: { fontFamily: "System", fontSize: 14, fontWeight: "700", color: TEXT, lineHeight: 16 },
  statSub: { fontFamily: "System", fontSize: 10, color: MUTED, marginTop: 2 },
  divider: { width: 1, backgroundColor: BORDER, alignSelf: "stretch" },
  clockLabel: { fontFamily: "System", fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 6 },
  sunRow: { fontFamily: "System", fontSize: 13, color: TEXT, marginBottom: 8 },
  sunTime: { fontFamily: "System", fontSize: 13, fontWeight: "500", color: TEXT },
  maloHeader: { fontFamily: "System", fontSize: 9, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 8 },
  maloText: { fontFamily: "System", fontSize: 14, lineHeight: 24, color: TEXT },
  maloLoading: { fontFamily: "System", fontSize: 13, color: MUTED, fontStyle: "italic" },
  maloRefresh: { width: "100%", paddingVertical: 13, backgroundColor: "rgba(43,139,201,0.08)", borderWidth: 1, borderColor: "rgba(43,139,201,0.25)", borderRadius: 12, alignItems: "center", marginTop: 8 },
  overlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(10,50,90,0.4)" },
  sheet: { backgroundColor: "white", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: "#D0E8F5", paddingHorizontal: 20, maxHeight: "88%", elevation: 20 },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#C0D8EC", alignSelf: "center", marginTop: 12, marginBottom: 4 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, marginBottom: 6 },
  sheetTitle: { fontSize: 17, color: TEXT, fontFamily: "System" },
  closeBtn: { backgroundColor: "#EDF5FB", borderWidth: 1, borderColor: "#C0D8EC", borderRadius: 15, width: 30, height: 30, alignItems: "center", justifyContent: "center" },
  horaire: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 },
  horaireBadge: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  horaireType: { fontFamily: "System", fontSize: 10, fontWeight: "700" },
  horaireHaut: { fontWeight: "700" },
  crossing: { borderWidth: 1, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12 },
  miniCard: { flex: 1, backgroundColor: "#F0F8FD", borderRadius: 12, padding: 12, alignItems: "center", borderWidth: 1, borderColor: BORDER },
  miniCardLabel: { fontFamily: "System", fontSize: 9, color: MUTED, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  miniCardValue: { fontFamily: "System", fontSize: 17, fontWeight: "700", color: CYAN, marginTop: 4 },
  moisTitle: { fontFamily: "System", fontSize: 12, fontWeight: "700", color: BLUE, textTransform: "uppercase", letterSpacing: 1.5, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: BORDER },
  coefBadge: { alignItems: "center", borderWidth: 1, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 8, minWidth: 40 },
  meteoCard: { backgroundColor: "#F0F8FD", borderWidth: 1, borderColor: BORDER, borderRadius: 12, padding: 13, marginBottom: 0 },
  meteoCardLabel: { fontFamily: "System", fontSize: 10, color: MUTED, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  meteoCardValue: { fontFamily: "System", fontSize: 19, fontWeight: "700", color: TEXT },
});
