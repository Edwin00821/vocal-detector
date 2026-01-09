"use client"

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useRef, useState, useEffect, useCallback } from "react"
import * as tf from "@tensorflow/tfjs"

import { FFT_SIZE, INPUT_RANGE, MIN_VOLUME_DB, SMOOTHING_TIME_CONSTANT, VOWELS, VOWEL_TO_INDEX } from "@/lib/constants"
import { preprocessAudio } from "@/lib/audio-utils"

type TrainingData = { xs: number[][]; ys: number[] }

export function useVowelDetector() {
  // Estados
  const [isAudioInitialized, setIsAudioInitialized] = useState(false)
  const [isRecording, setIsRecording] = useState<string | null>(null)
  const [isTraining, setIsTraining] = useState(false)
  const [isPredicting, setIsPredicting] = useState(false)
  const [trainingStatus, setTrainingStatus] = useState("")
  const [volume, setVolume] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [sampleCounts, setSampleCounts] = useState({
    A: 0,
    E: 0,
    I: 0,
    O: 0,
    U: 0,
  })
  const [prediction, setPrediction] = useState<{
    label: string
    confidence: number
    all: number[]
  } | null>(null)

  // Refs (para el bucle de alto rendimiento)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const loopRef = useRef<() => void>(null)

  const trainingDataRef = useRef<TrainingData>({ xs: [], ys: [] })
  const modelRef = useRef<tf.LayersModel | null>(null)

  // Refs de estado para evitar "stale closures" dentro del requestAnimationFrame
  const stateRef = useRef({ isRecording, isPredicting })
  useEffect(() => {
    stateRef.current = { isRecording, isPredicting }
  }, [isRecording, isPredicting])

  // --- Lógica del Modelo ---
  const trainModel = async () => {
    const data = trainingDataRef.current
    if (data.xs.length < 10) {
      setErrorMessage("Graba al menos 10 muestras.")
      return
    }

    setIsTraining(true)
    setTrainingStatus("Iniciando...")

    const tensorXs = tf.tensor2d(data.xs)
    const tensorYs = tf.tensor1d(data.ys, "int32")
    const oneHotYs = tf.oneHot(tensorYs, 5)

    const model = tf.sequential()
    model.add(
      tf.layers.dense({
        inputShape: [INPUT_RANGE],
        units: 128,
        activation: "relu",
      }),
    )
    model.add(tf.layers.dropout({ rate: 0.1 }))
    model.add(tf.layers.dense({ units: 64, activation: "relu" }))
    model.add(tf.layers.dense({ units: 5, activation: "softmax" }))

    model.compile({
      optimizer: tf.train.adam(0.005),
      loss: "categoricalCrossentropy",
      metrics: ["accuracy"],
    })

    await model.fit(tensorXs, oneHotYs, {
      epochs: 60,
      batchSize: 16,
      shuffle: true,
      callbacks: {
        onEpochEnd: (epoch, logs) =>
          setTrainingStatus(`Época ${epoch + 1} (Precisión: ${((logs?.acc ?? 0) * 100).toFixed(0)}%)`),
      },
    })

    modelRef.current = model
    tensorXs.dispose()
    tensorYs.dispose()
    oneHotYs.dispose()
    setIsTraining(false)
    setTrainingStatus("Modelo entrenado")
  }

  const predict = async (processedData: number[]) => {
    if (!modelRef.current) return
    const inputTensor = tf.tensor2d([processedData])
    const result = modelRef.current.predict(inputTensor) as tf.Tensor
    const probabilities = await result.data()

    let maxIdx = 0,
      maxProb = 0
    probabilities.forEach((prob, i) => {
      if (prob > maxProb) {
        maxProb = prob
        maxIdx = i
      }
    })

    if (maxProb > 0.6) {
      setPrediction({
        label: VOWELS[maxIdx],
        confidence: maxProb,
        all: Array.from(probabilities),
      })
    }
    inputTensor.dispose()
    result.dispose()
  }

  // --- Bucle de Audio/Visual ---
  const loop = useCallback(() => {
    if (!analyserRef.current || !canvasRef.current) return
    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return

    if (loopRef.current) {
      rafIdRef.current = requestAnimationFrame(loopRef.current)
    }

    const bufferLength = analyserRef.current.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)
    analyserRef.current.getByteFrequencyData(dataArray)

    // 1. Dibujar (Simplificado para el hook)
    const width = canvasRef.current.width
    const height = canvasRef.current.height

    // Fondo adaptado al tema
    const isDark = document.documentElement.classList.contains("dark")
    ctx.fillStyle = isDark ? "rgb(23, 23, 23)" : "rgb(255, 255, 255)"
    ctx.fillRect(0, 0, width, height)

    const relevantData = dataArray.slice(0, INPUT_RANGE)
    const barWidth = (width / INPUT_RANGE) * 0.85
    let barX = 0

    let sum = 0
    for (let i = 0; i < INPUT_RANGE; i++) {
      const val = relevantData[i]
      sum += val * val

      const percent = val / 255

      // Color minimalista según tema
      const opacity = 0.15 + percent * 0.75
      ctx.fillStyle = isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`

      const barHeight = height * percent * 0.75
      const y = height - barHeight

      ctx.fillRect(barX, y, barWidth, barHeight)
      barX += barWidth + 1
    }

    // 2. Calcular Volumen
    const rms = Math.sqrt(sum / INPUT_RANGE)
    const currentVolume = Math.min(100, (rms / 128) * 100)
    setVolume(currentVolume)

    // 3. Lógica de Grabación/Predicción
    const { isRecording, isPredicting } = stateRef.current

    if (currentVolume > MIN_VOLUME_DB) {
      if (isRecording) {
        const processed = preprocessAudio(dataArray)
        trainingDataRef.current.xs.push(processed)
        trainingDataRef.current.ys.push(VOWEL_TO_INDEX[isRecording])
        setSampleCounts((prev) => ({
          ...prev,
          [isRecording as keyof typeof prev]: prev[isRecording as keyof typeof prev] + 1,
        }))
      } else if (isPredicting && modelRef.current) {
        predict(preprocessAudio(dataArray))
      }
    }
  }, [])

  // --- Inicialización ---
  const startAudio = async () => {
    try {
      if (audioContextRef.current) return
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = FFT_SIZE
      analyser.smoothingTimeConstant = SMOOTHING_TIME_CONSTANT

      const source = audioCtx.createMediaStreamSource(stream)
      source.connect(analyser)

      audioContextRef.current = audioCtx
      analyserRef.current = analyser

      setIsAudioInitialized(true)

      if (loopRef.current) loopRef.current()
      loop()
    } catch (err) {
      console.error(err)
      setErrorMessage("Error al acceder al micrófono")
    }
  }

  const resetData = () => {
    trainingDataRef.current = { xs: [], ys: [] }
    setSampleCounts({ A: 0, E: 0, I: 0, O: 0, U: 0 })
    modelRef.current = null
    setTrainingStatus("")
    setPrediction(null)
  }

  useEffect(() => {
    loopRef.current = loop
  }, [loop])

  // Cleanup
  useEffect(() => {
    return () => {
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current)
      if (audioContextRef.current) audioContextRef.current.close()
    }
  }, [])

  return {
    canvasRef,
    startAudio,
    isAudioInitialized,
    volume,
    prediction,
    isRecording,
    setIsRecording,
    sampleCounts,
    trainModel,
    isTraining,
    trainingStatus,
    isPredicting,
    setIsPredicting,
    resetData,
    errorMessage,
    // eslint-disable-next-line react-hooks/refs
    hasModel: !!modelRef.current,
  }
}
