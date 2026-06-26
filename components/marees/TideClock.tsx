import Svg, { Circle, Line, Text as SvgText, Rect, Defs, RadialGradient, Stop } from "react-native-svg";
import { sineTide } from "@/hooks/marees/useTide";
import { type Maree } from "@/data/marees/shom2026";

type Props = { marees: Maree[]; nowMin: number; coef: number | null };

export default function TideClock({ marees, nowMin, coef }: Props) {
  const S = 110, R = S / 2;
  const curH = sineTide(nowMin, marees);
  const maxH = Math.max(...marees.map(m => m.haut));
  const minH = Math.min(...marees.map(m => m.haut));
  const frac = (curH - minH) / (maxH - minH);
  const handRad = ((180 - frac * 180) - 90) * (Math.PI / 180);
  const hLen = R * 0.56;
  const hx = R + Math.cos(handRad) * hLen, hy = R + Math.sin(handRad) * hLen;

  return (
    <Svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
      <Defs>
        <RadialGradient id="clkl" cx="45%" cy="40%">
          <Stop offset="0%" stopColor="#E8F4FC" /><Stop offset="100%" stopColor="#D0E8F5" />
        </RadialGradient>
      </Defs>
      <Circle cx={R} cy={R} r={R - 1} fill="url(#clkl)" stroke="#A8CCE8" strokeWidth={1.5} />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180), maj = i % 3 === 0;
        return <Line key={i} x1={R + Math.cos(a) * (R - 5)} y1={R + Math.sin(a) * (R - 5)} x2={R + Math.cos(a) * (R - (maj ? 13 : 7))} y2={R + Math.sin(a) * (R - (maj ? 13 : 7))} stroke={maj ? "#2B8BC9" : "#90BCD8"} strokeWidth={maj ? 1.5 : 0.8} />;
      })}
      <SvgText x={R} y={16} textAnchor="middle" fontSize={8} fontWeight="700" fill="#1A6A9A" fontFamily="System">PM</SvgText>
      <SvgText x={R} y={S - 5} textAnchor="middle" fontSize={8} fontWeight="700" fill="#90B0C8" fontFamily="System">BM</SvgText>
      {[1,2,3,4,5].map((n,i) => { const a=((i*30+30)-90)*(Math.PI/180); return <SvgText key={n} x={R+Math.cos(a)*(R-18)} y={R+Math.sin(a)*(R-18)+3} textAnchor="middle" fontSize={7.5} fill="#6AAACB" fontFamily="System">{n}</SvgText>; })}
      {[1,2,3,4,5].map((n,i) => { const a=((i*30+210)-90)*(Math.PI/180); return <SvgText key={`b${n}`} x={R+Math.cos(a)*(R-18)} y={R+Math.sin(a)*(R-18)+3} textAnchor="middle" fontSize={7.5} fill="#A8C8DC" fontFamily="System">{n}</SvgText>; })}
      <Rect x={R-13} y={R-9} width={26} height={18} rx={4} fill="white" stroke="#A8CCE8" strokeWidth={1} />
      <SvgText x={R} y={R+4.5} textAnchor="middle" fontSize={10} fontWeight="700" fill="#1A6A9A" fontFamily="System">{coef ?? "-"}</SvgText>
      <Line x1={R} y1={R} x2={hx} y2={hy} stroke="#1A6A9A" strokeWidth={2.5} strokeLinecap="round" />
      <Circle cx={R} cy={R} r={3.5} fill="#2B8BC9" /><Circle cx={R} cy={R} r={1.5} fill="white" />
    </Svg>
  );
}
