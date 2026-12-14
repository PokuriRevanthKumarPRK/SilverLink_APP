'use client'

import { useEffect, useRef, useState } from 'react'

// Age estimation runs fully in the browser with face-api.js (Software Sphere model).
// The captured frame is analysed locally and is never uploaded or stored.
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/model'
const MIN_AGE = 60
const LOADING_STATES = { loading: 'loading', ready: 'ready', error: 'error' }

export function FaceAgeCheck({ onVerified, onRejected, locale }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [status, setStatus] = useState(LOADING_STATES.loading)
  const [message, setMessage] = useState('')
  const [isAnalysing, setIsAnalysing] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function start() {
      try {
        const faceapi = (await import('face-api.js')).default ?? (await import('face-api.js'))
        if (cancelled) return
        await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL)
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
        await faceapi.nets.ageGenderNet.loadFromUri(MODEL_URL)
        if (cancelled) return
        setStatus(LOADING_STATES.ready)
      } catch {
        if (!cancelled) {
          setStatus(LOADING_STATES.error)
          setMessage('The age check could not start. Please check your connection and try again.')
        }
      }
    }

    start()
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  async function startCamera() {
    setMessage('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' } })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      setMessage('Camera access is needed for the age check. Please allow camera access and try again.')
    }
  }

  async function captureAndAnalyse() {
    if (!videoRef.current) return
    setIsAnalysing(true)
    setMessage('')

    try {
      const faceapi = (await import('face-api.js')).default ?? (await import('face-api.js'))
      const detections = await faceapi
        .detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withAgeAndGender()

      if (!detections || detections.length === 0) {
        setMessage('No face detected. Make sure your face is well lit and fills the frame, then try again.')
        return
      }

      const estimated = Math.round(detections[0].age)
      if (estimated >= MIN_AGE) {
        streamRef.current?.getTracks().forEach((track) => track.stop())
        onVerified(estimated)
      } else {
        onRejected(estimated)
      }
    } catch {
      setMessage('The age check failed. Please try again.')
    } finally {
      setIsAnalysing(false)
    }
  }

  if (status === LOADING_STATES.error) {
    return (
      <div className="flex flex-col gap-4 rounded-2xl border border-destructive bg-card p-6">
        <p className="text-lg text-foreground">{message}</p>
        <button
          type="button"
          onClick={() => setStatus(LOADING_STATES.loading) || window.location.reload()}
          className="w-fit rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
      <p className="text-lg leading-relaxed text-foreground">
        To continue, we take a quick photo from your camera to check you are {MIN_AGE} or older. The photo is checked
        instantly on your device and is never saved or sent anywhere.
      </p>

      {status === LOADING_STATES.loading && <p className="text-lg text-muted-foreground">Loading the age check...</p>}

      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
        <video ref={videoRef} className="size-full object-cover" playsInline muted />
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {message && <p className="text-base text-foreground">{message}</p>}

      <div className="flex flex-wrap gap-3">
        {!streamRef.current ? (
          <button
            type="button"
            onClick={startCamera}
            disabled={status !== LOADING_STATES.ready}
            className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground disabled:opacity-50"
          >
            Turn on camera
          </button>
        ) : (
          <button
            type="button"
            onClick={captureAndAnalyse}
            disabled={isAnalysing || status !== LOADING_STATES.ready}
            className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground disabled:opacity-50"
          >
            {isAnalysing ? 'Checking...' : 'Take photo and check'}
          </button>
        )}
      </div>
    </div>
  )
}
