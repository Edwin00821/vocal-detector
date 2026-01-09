
export const FFT_SIZE = 1024;// Rango de frecuencias relevante para voz humana (~0 a 4kHz con sample rate estándar)
export const INPUT_RANGE = 100; 
export const SMOOTHING_TIME_CONSTANT = 0.8;
export const MIN_VOLUME_DB = 15;

export const VOWELS = ["A", "E", "I", "O", "U"];

export const VOWEL_TO_INDEX: Record<string, number> = {
  A: 0, E: 1, I: 2, O: 3, U: 4,
};
