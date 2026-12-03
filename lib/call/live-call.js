// Peer-to-peer video using Supabase Realtime broadcast for signalling.
// The channel is private, so only match participants can receive its messages (see the realtime policies).
const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

export async function startLiveCall({
  supabase,
  matchId,
  localUserId,
  partnerId,
  onLocalStream,
  onRemoteStream,
  onConnectionState,
}) {
  const localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
  onLocalStream(localStream)

  const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS })
  localStream.getTracks().forEach((track) => peer.addTrack(track, localStream))
  peer.ontrack = (event) => onRemoteStream(event.streams[0])
  peer.onconnectionstatechange = () => onConnectionState(peer.connectionState)

  const channel = supabase.channel(`call:${matchId}`, {
    config: { private: true, broadcast: { self: false } },
  })
  const send = (event, payload) => channel.send({ type: 'broadcast', event, payload })

  // The participant with the smaller id always makes the offer, so only one side negotiates.
  const isInitiator = localUserId < partnerId
  const pendingCandidates = []
  let offerSent = false

  peer.onicecandidate = (event) => {
    if (event.candidate) send('ice', { candidate: event.candidate.toJSON() })
  }

  async function flushPendingCandidates() {
    while (pendingCandidates.length > 0) {
      await peer.addIceCandidate(pendingCandidates.shift())
    }
  }

  async function sendOffer() {
    if (offerSent) return
    offerSent = true
    const offer = await peer.createOffer()
    await peer.setLocalDescription(offer)
    await send('offer', { description: peer.localDescription.toJSON() })
  }

  channel
    .on('broadcast', { event: 'join' }, async () => {
      if (isInitiator) {
        await sendOffer()
      } else {
        // Replies so the initiator learns we are here even if it joined after us.
        await send('join', {})
      }
    })
    .on('broadcast', { event: 'offer' }, async ({ payload }) => {
      if (isInitiator) return
      await peer.setRemoteDescription(payload.description)
      await flushPendingCandidates()
      const answer = await peer.createAnswer()
      await peer.setLocalDescription(answer)
      await send('answer', { description: peer.localDescription.toJSON() })
    })
    .on('broadcast', { event: 'answer' }, async ({ payload }) => {
      if (!isInitiator) return
      await peer.setRemoteDescription(payload.description)
      await flushPendingCandidates()
    })
    .on('broadcast', { event: 'ice' }, async ({ payload }) => {
      if (peer.remoteDescription) {
        await peer.addIceCandidate(payload.candidate)
      } else {
        pendingCandidates.push(payload.candidate)
      }
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') send('join', {})
    })

  return {
    stop() {
      supabase.removeChannel(channel)
      peer.close()
      localStream.getTracks().forEach((track) => track.stop())
    },
  }
}
