"use client";

import { Circle } from "lucide-react";

import { VOWELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface Props {
  isAudioInitialized: boolean;
  isRecording: string | null;
  setIsRecording: (v: string | null) => void;
  sampleCounts: Record<string, number>;
  resetData: () => void;
  trainModel: () => void;
  isTraining: boolean;
  trainingStatus: string;
  isPredicting: boolean;
  setIsPredicting: (v: boolean) => void;
  hasModel: boolean;
}

export function ControlPanel({
  isAudioInitialized,
  isRecording,
  setIsRecording,
  sampleCounts,
  resetData,
  trainModel,
  isTraining,
  trainingStatus,
  isPredicting,
  setIsPredicting,
  hasModel,
}: Props) {
  return (
    <div className="w-full max-w-2xl mx-auto space-y-6">
      {/* Sección de Grabación */}
      <div className="bg-muted/30 p-8 rounded-lg">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Grabar Datos
          </h2>
          <button
            onClick={resetData}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Reiniciar
          </button>
        </div>

        <div className="grid grid-cols-5 gap-3">
          {VOWELS.map((vowel) => (
            <button
              key={vowel}
              onMouseDown={() => isAudioInitialized && setIsRecording(vowel)}
              onMouseUp={() => setIsRecording(null)}
              onMouseLeave={() => setIsRecording(null)}
              onTouchStart={(e) => {
                e.preventDefault();
                // eslint-disable-next-line @typescript-eslint/no-unused-expressions
                isAudioInitialized && setIsRecording(vowel);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                setIsRecording(null);
              }}
              disabled={!isAudioInitialized || isPredicting}
              className={`
                relative flex flex-col items-center justify-center p-6 rounded
                transition-all select-none
                ${
                  isRecording === vowel
                    ? "bg-foreground text-background scale-95"
                    : "bg-background hover:bg-muted"
                }
                disabled:opacity-30 disabled:cursor-not-allowed
              `}
            >
              <span className="text-2xl font-light">{vowel}</span>
              <span className="absolute bottom-2 right-2 text-[9px] text-muted-foreground">
                {sampleCounts[vowel]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-muted/30 p-8 rounded-lg space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Modelo
        </h2>

        <button
          onClick={trainModel}
          disabled={isTraining || isPredicting || !isAudioInitialized}
          className={`
            w-full py-4 px-6 rounded font-medium transition-all
            ${
              isTraining
                ? "bg-muted text-muted-foreground cursor-wait"
                : "bg-foreground text-background hover:opacity-80"
            }
            disabled:opacity-30 disabled:cursor-not-allowed
          `}
        >
          {isTraining ? trainingStatus : "Entrenar"}
        </button>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <Circle
              className={`w-2 h-2 ${
                isPredicting ? "fill-foreground" : "fill-muted-foreground"
              }`}
            />
            <span className="text-sm text-muted-foreground">Predicción</span>
          </div>
          <button
            type="button"
            onClick={() => setIsPredicting(!isPredicting)}
            disabled={!hasModel}
            aria-pressed={isPredicting}
            className={cn(
              "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              isPredicting ? "bg-black/90" : "bg-gray-200",
              !hasModel && "cursor-not-allowed opacity-50"
            )}
          >
            <span className="sr-only">Activar predicción</span>
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out",
                isPredicting ? "translate-x-5" : "translate-x-0"
              )}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
