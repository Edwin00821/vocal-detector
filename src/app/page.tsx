"use client"

import { Mic } from "lucide-react"

import { useVowelDetector } from "@/hooks/use-vowel-detector"
import { ControlPanel } from "@/components/control-panel"

export default function VowelDetectorPage() {
  const { canvasRef, startAudio, isAudioInitialized, prediction, errorMessage, ...controls } = useVowelDetector()

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-12">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-light tracking-tight text-foreground">Detector de Vocales</h1>
          <p className="text-sm text-muted-foreground">IA Neural • Tiempo Real</p>
        </div>

        <div className="relative w-full max-w-3xl aspect-video bg-background border border-border/50 rounded-lg overflow-hidden">
          {!isAudioInitialized && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/95 backdrop-blur-sm z-10">
              <button
                onClick={startAudio}
                className="px-8 py-3 bg-foreground text-background font-medium rounded flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <Mic className="w-4 h-4" />
                Iniciar
              </button>
            </div>
          )}
          <canvas ref={canvasRef} width={800} height={450} className="w-full h-full" />

          {controls.isPredicting && prediction && (
            <div className="absolute top-6 right-6 bg-background/80 backdrop-blur-md p-4 rounded border border-border/50">
              <div className="text-5xl font-extralight text-foreground tabular-nums">{prediction.label}</div>
              <div className="text-xs text-muted-foreground text-right mt-1 tabular-nums">
                {(prediction.confidence * 100).toFixed(0)}%
              </div>
            </div>
          )}
        </div>

        <ControlPanel isAudioInitialized={isAudioInitialized} {...controls} />

        {errorMessage && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-foreground text-background px-6 py-3 rounded text-sm">
            {errorMessage}
          </div>
        )}
      </div>

      <footer className="w-full border-t border-border/50 bg-muted/30 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="text-sm text-muted-foreground">
            <p className="font-medium text-foreground">© {new Date().getFullYear()} Astudillo Pérez Edwin Uriel</p>
            <p className="text-xs mt-1">ESCOM</p>
          </div>
          <div className="text-sm text-muted-foreground">
            <p className="font-medium text-foreground">Procesamiento Digital de Señales</p>
            <p className="text-xs mt-1">Prof. Jacqueline Arzate Gordillo</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
