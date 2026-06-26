import { useState, useEffect } from "react";

export type Weather = { air: number; vent: number; ventDir: number; code: number };

export function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [seaTemp, setSeaTemp] = useState(17.5);

  useEffect(() => {
    fetch("https://api.open-meteo.com/v1/forecast?latitude=48.6484&longitude=-2.0107&current=temperature_2m,wind_speed_10m,wind_direction_10m,weathercode&timezone=Europe%2FParis&forecast_days=1")
      .then(r => r.json())
      .then(d => setWeather({ air: Math.round(d.current.temperature_2m), vent: Math.round(d.current.wind_speed_10m), ventDir: d.current.wind_direction_10m, code: d.current.weathercode }))
      .catch(() => setWeather({ air: 19, vent: 22, ventDir: 200, code: 1 }));

    fetch("https://api.open-meteo.com/v1/forecast?latitude=48.45&longitude=-2.25&hourly=sea_surface_temperature&timezone=Europe%2FParis&forecast_days=1")
      .then(r => r.json())
      .then(d => { const t = d.hourly?.sea_surface_temperature?.[new Date().getHours()]; setSeaTemp(t ? Math.round((t + 2) * 10) / 10 : 17.5); })
      .catch(() => setSeaTemp(17.5));
  }, []);

  return { weather, seaTemp };
}

export const SKY_EMOJI: Record<number, string> = { 0:"☀️",1:"🌤️",2:"⛅",3:"☁️",45:"🌫️",61:"🌧️",80:"🌦️" };

export function skyLabel(code: number): string {
  const labels: Record<number, string> = { 0:"Dégagé",1:"Peu nuageux",2:"Partiellement nuageux",3:"Nuageux",45:"Brumeux",61:"Pluie",80:"Averses" };
  return labels[code] ?? labels[Math.floor(code / 10) * 10] ?? "Variable";
}
