'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useTranslation } from '@/components/i18n-provider'
import { SafetyPanel } from '@/components/safety-panel'
import { Button } from '@/components/ui/button'
import { conversationStarter } from '@/lib/call/starters'
import { startLiveCall } from '@/lib/call/live-call'
import { sendJson } from '@/lib/fetcher'
import { createClient } from '@/lib/supabase/client'

const FEEDBACK_OPTIONS = [
  { type: 'enjoyed', label: 'I enjoyed talking' },
  { type: 'connect_again', label: 'I would like to talk again' },
  { type: 'find_different', label: 'Find me someone different' },
]

export function CallRoom({ match, userId }) {
  const { t } = useTranslation()
  const [phase, setPhase] = useState('ready')
  const [call, setCall] = useState(null)
  const [callError, setCallError] = useState('')
  const [isConfirmingEnd, setIsConfirmingEnd] = useState(false)
  const [starterOffset, setStarterOffset] = useState(0)
  const [feedbackSent, setFeedbackSent] = useState(false)
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)

  const partnerName = match.partner.name
  const starter = conversationStarter(match.sharedInterests.map((interest) => interest.id), starterOffset)

  async function startCall() {
    setCallError('')
    setPhase('starting')
    const result = await sendJson('/api/calls', 'POST', { matchId: match.id })
    if (!result.ok) {
      setPhase('ready')
      setCallError(t('errorGeneric'))
      return
    }
    setCall({ id: result.data.call.id, mode: result.data.call.mode })
    setPhase('active')
  }

  useEffect(() => {
    if (phase !== 'active' || call?.mode !== 'live') return undefined

    let stop = () => {}
    let isCancelled = false
    startLiveCall({
      supabase: createClient(),
      matchId: match.id,
      localUserId: userId,
      partnerId: match.partner.id,
      onLocalStream: (stream) => {
        if (localVideoRef.current) localVideoRef.current.srcObject = stream
      },
      onRemoteStream: (stream) => {
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = stream
      },
      onConnectionState: () => {},
    })
      .then((handle) => {
        if (isCancelled) handle.stop()
        else stop = handle.stop
      })
      .catch(() => {
        if (!isCancelled) setCallError(t('errorGeneric'))
      })

    return () => {
      isCancelled = true
      stop()
    }
  }, [phase, call, match.id, match.partner.id, userId, t])

  async function endCall() {
    setIsConfirmingEnd(false)
    setPhase('ended')
    if (call) await sendJson('/api/calls', 'PATCH', { callId: call.id })
  }

  async function sendFeedback(feedbackType) {
    const result = await sendJson('/api/feedback', 'POST', { matchId: match.id, feedbackType })
    if (result.ok) setFeedbackSent(true)
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <section aria-labelledby="call-heading" className="flex flex-col gap-6">
        <h1 id="call-heading" className="text-balance text-3xl font-bold text-foreground">
          {t('callWith', { name: partnerName })}
        </h1>

        {call?.mode === 'demo' && (
          <p role="note" className="rounded-lg bg-muted p-4 text-lg text-foreground">
            {t('demoCallNotice')}
          </p>
        )}

        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-muted">
          {call?.mode === 'live' ? (
            <>
              <video ref={remoteVideoRef} autoPlay playsInline aria-label={t('callWith', { name: partnerName })} className="size-full object-cover" />
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                aria-label={t('youLabel')}
                className="absolute bottom-3 right-3 w-32 rounded-lg border border-border bg-card"
              />
            </>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-28 items-center justify-center rounded-full text-5xl font-bold text-primary-foreground"
                style={{ backgroundColor: match.partner.avatarColor }}
              >
                {partnerName.charAt(0)}
              </span>
              <p className="text-xl text-foreground">{partnerName}</p>
            </div>
          )}
        </div>

        {callError && (
          <p role="alert" className="text-lg text-destructive">
            {callError}
          </p>
        )}

        {phase === 'ready' && (
          <Button size="lg" onClick={startCall}>
            {t('startCall')}
          </Button>
        )}

        {phase === 'starting' && (
          <p role="status" className="text-lg text-muted-foreground">
            {t('searchingB')}
          </p>
        )}

        {phase === 'active' && !isConfirmingEnd && (
          <Button size="lg" variant="destructive" onClick={() => setIsConfirmingEnd(true)}>
            {t('endCall')}
          </Button>
        )}

        {phase === 'active' && isConfirmingEnd && (
          <div role="alertdialog" aria-labelledby="end-call-question" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
            <p id="end-call-question" className="text-xl font-bold text-foreground">
              {t('confirmEndCall')}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button size="lg" variant="destructive" onClick={endCall}>
                {t('yesEndCall')}
              </Button>
              <Button size="lg" variant="outline" onClick={() => setIsConfirmingEnd(false)}>
                {t('keepTalking')}
              </Button>
            </div>
          </div>
        )}

        {phase === 'ended' && (
          <div role="status" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
            <p className="text-xl text-foreground">{t('endedCall')}</p>
            {feedbackSent ? (
              <p className="text-lg text-foreground">{t('saved')}</p>
            ) : (
              <div className="flex flex-col gap-3">
                {FEEDBACK_OPTIONS.map((option) => (
                  <Button key={option.type} variant="outline" size="lg" onClick={() => sendFeedback(option.type)}>
                    {option.label}
                  </Button>
                ))}
              </div>
            )}
            <Link href="/home" className="text-lg font-bold text-primary underline underline-offset-4">
              {t('navHome')}
            </Link>
          </div>
        )}
      </section>

      <aside className="flex flex-col gap-6">
        <section aria-labelledby="starter-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 id="starter-heading" className="text-2xl font-bold text-foreground">
            {t('starterTitle')}
          </h2>
          <p className="text-lg leading-relaxed text-foreground">{starter.text}</p>
          <Button variant="outline" onClick={() => setStarterOffset(starterOffset + 1)}>
            {t('starterNew')}
          </Button>
        </section>
        <SafetyPanel partnerId={match.partner.id} partnerName={partnerName} />
      </aside>
    </div>
  )
}
