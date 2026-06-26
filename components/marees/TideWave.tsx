import React from "react";
import Svg, { Path, Line, Circle, Text as SvgText, Rect, Defs, LinearGradient, Stop } from "react-native-svg";
import { sineTide, findCrossings, toMin } from "@/hooks/marees/useTide";
import { type Maree } from "@/data/marees/shom2026";

const SEUIL = 6.5;

type Props = { marees: Maree[]; nowMin: number; curH: number; compact?: boolean; width?: number };

export default function TideWave({ marees, nowMin, curH, compact = false, width = 340 }: Props) {
  const W = width, H = compact ? 64 : 140;
  const padT = compact ? 4 : 16, padB = compact ? 8 : 26, padL = compact ? 2 : 28, padR = 4;
  const iW = W - padL - padR, iH = H - padT - padB;

  const pts = Array.from({ length: 241 }, (_, i) => {
    const m = i * 6;
    return { x: padL + (m / 1440) * iW, y: padT + iH - (sineTide(m, marees) / 14) * iH };
  });

  const line = pts.map((p, i) => {
    if (i === 0) return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    const cx = ((pts[i - 1].x + p.x) / 2).toFixed(1);
    return `C${cx},${pts[i - 1].y.toFixed(1)} ${cx},${p.y.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(" ");

  const area = `${line} L${(padL + iW).toFixed(1)},${(H - padB).toFixed(1)} L${padL},${(H - padB).toFixed(1)} Z`;
  const seuilY = padT + iH - (SEUIL / 14) * iH;
  const nowX = padL + (nowMin / 1440) * iW;
  const nowY = padT + iH - (curH / 14) * iH;
  const crossings = compact ? [] : findCrossings(marees);

  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Defs>
        <LinearGradient id="wgl" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#2B8BC9" stopOpacity={compact ? 0.55 : 0.3} />
          <Stop offset="100%" stopColor="#2B8BC9" stopOpacity={0.04} />
        </LinearGradient>
      </Defs>
      {!compact && [0, 4, 8, 12].map(v => (
        <Line key={v} x1={padL} y1={padT + iH - (v / 14) * iH} x2={padL + iW} y2={padT + iH - (v / 14) * iH} stroke="rgba(0,80,160,0.08)" strokeWidth={1} />
      ))}
      <Path d={area} fill="url(#wgl)" />
      <Path d={line} fill="none" stroke="#2B8BC9" strokeWidth={compact ? 2.5 : 2.2} strokeLinecap="round" />
      {!compact && <>
        <Line x1={padL} y1={seuilY} x2={padL + iW} y2={seuilY} stroke="#E05030" strokeDasharray="5 4" strokeWidth={1.2} opacity={0.7} />
        <Rect x={padL + iW - 42} y={seuilY - 9} width={42} height={13} rx={4} fill="#E05030" />
        <SvgText x={padL + iW - 21} y={seuilY + 1.5} textAnchor="middle" fontSize={7.5} fill="white" fontFamily="System" fontWeight="700">6,50 m</SvgText>
        {crossings.map((c, i) => {
          const cx = padL + (toMin(c.time.replace("h", ":")) / 1440) * iW;
          return <React.Fragment key={i}>
            <Circle cx={cx} cy={seuilY} r={4} fill={c.rising ? "#28A06A" : "#E06040"} stroke="rgba(255,255,255,0.5)" strokeWidth={1} />
            <SvgText x={cx} y={seuilY + (c.rising ? 14 : -5)} textAnchor="middle" fontSize={7} fill={c.rising ? "#1A7050" : "#C04020"} fontFamily="System" fontWeight="700">{c.rising ? "↑" : "↓"}{c.time}</SvgText>
          </React.Fragment>;
        })}
        {[0, 6, 12, 18, 24].map(h => (
          <SvgText key={h} x={padL + (h / 24) * iW} y={H - 6} textAnchor="middle" fontSize={8} fill="rgba(30,80,140,0.45)" fontFamily="System">{String(h).padStart(2, "0")}h</SvgText>
        ))}
        {[0, 4, 8, 12].map(v => (
          <SvgText key={v} x={padL - 4} y={padT + iH - (v / 14) * iH + 3} textAnchor="end" fontSize={8} fill="rgba(30,80,140,0.45)" fontFamily="System">{v}</SvgText>
        ))}
      </>}
      <Line x1={nowX} y1={padT} x2={nowX} y2={padT + iH} stroke="rgba(30,100,180,0.3)" strokeWidth={1} strokeDasharray="3 3" />
      <Circle cx={nowX} cy={nowY} r={6} fill="white" stroke="#2B8BC9" strokeWidth={2} />
      <Circle cx={nowX} cy={nowY} r={3} fill="#2B8BC9" />
      {!compact && <>
        <Rect x={nowX - 17} y={nowY - 21} width={34} height={13} rx={5} fill="#2B8BC9" />
        <SvgText x={nowX} y={nowY - 12} textAnchor="middle" fontSize={8} fill="white" fontFamily="System" fontWeight="700">{curH.toFixed(1)}m</SvgText>
      </>}
    </Svg>
  );
}
