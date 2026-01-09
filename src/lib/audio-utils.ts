import { INPUT_RANGE } from "./constants";

// Función pura para limpiar la señal de audio antes de que la vea la IA
export const preprocessAudio = (dataArray: Uint8Array): number[] => {
  // 1. Recortar frecuencias innecesarias (agudos extremos)
  const cropped = Array.from(dataArray).slice(0, INPUT_RANGE);
  
  // 2. Normalización Min-Max (Hace que el volumen no importe tanto)
  const maxVal = Math.max(...cropped);
  if (maxVal === 0) return cropped.map(() => 0);

  return cropped.map(val => val / maxVal);
};
