import Svg, { Circle, Text as SvgText, Polygon } from "react-native-svg";

type Props = { deg: number; size?: number };

export default function WindCompass({ deg, size = 50 }: Props) {
  const C = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={C} cy={C} r={C - 1} fill="white" stroke="#C0D8EC" strokeWidth={1.5} />
      {(["N","E","S","O"] as const).map((d, i) => {
        const a = (i * 90 - 90) * (Math.PI / 180);
        return <SvgText key={d} x={C + Math.cos(a)*(C*0.64)} y={C + Math.sin(a)*(C*0.64)+3} textAnchor="middle" fontSize={size*0.14} fill="#5A90B8" fontFamily="System">{d}</SvgText>;
      })}
      <Polygon points={`${C},${C*0.16} ${C+C*0.12},${C*0.8} ${C},${C*0.68} ${C-C*0.12},${C*0.8}`} fill="#E05030" transform={`rotate(${deg},${C},${C})`} />
      <Polygon points={`${C},${C*1.84} ${C+C*0.12},${C*1.2} ${C},${C*1.32} ${C-C*0.12},${C*1.2}`} fill="#90BCD8" transform={`rotate(${deg},${C},${C})`} />
      <Circle cx={C} cy={C} r={size*0.05} fill="#2B8BC9" />
    </Svg>
  );
}
