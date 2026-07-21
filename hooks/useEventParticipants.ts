'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Participant, ParticipantTeam } from '@/lib/types'
import {
  encodeRegistrationToken,
  encodeUsernameKey,
  getDeviceFingerprint,
  getOrCreateDeviceToken,
} from '@/lib/device'

export function useEventParticipants(eventId: string) {
  const [participants, setParticipants] = useState<Participant[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!eventId) return
    const supabase = createClient()
    const { data, error: err } = await supabase
      .from('participants')
      .select('*')
      .eq('event_id', eventId)
      .order('created_at', { ascending: true })
    if (err) setError(err.message)
    else setParticipants((data as Participant[]) ?? [])
    setLoading(false)
  }, [eventId])

  useEffect(() => {
    void refresh()
    const supabase = createClient()
    const channel = supabase
      .channel(`event-participants-${eventId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `event_id=eq.${eventId}`,
        },
        () => void refresh(),
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [eventId, refresh])

  const register = useCallback(
    async (username: string, team: ParticipantTeam) => {
      const supabase = createClient()
      const deviceToken = getOrCreateDeviceToken()
      const registration_token = encodeRegistrationToken(deviceToken, eventId)
      const username_key = encodeUsernameKey(username, eventId)
      const device_fingerprint = getDeviceFingerprint()

      const { error: err } = await supabase.from('participants').insert({
        event_id: eventId,
        username: username.trim(),
        team,
        status: 'active',
        registration_token,
        username_key,
        device_fingerprint,
      })

      if (err) {
        if (err.code === '23505') {
          throw new Error('Ya estás registrado en este evento (o el nombre ya existe).')
        }
        throw new Error(err.message)
      }
      await refresh()
    },
    [eventId, refresh],
  )

  const markWinner = useCallback(
    async (participantId: string, username: string, prizeId?: string | null) => {
      const supabase = createClient()
      await supabase
        .from('participants')
        .update({ status: 'winner' })
        .eq('id', participantId)

      const { data: drawing } = await supabase
        .from('drawings')
        .insert({
          event_id: eventId,
          prize_id: prizeId ?? null,
          status: 'completed',
        })
        .select('id')
        .single()

      if (drawing) {
        await supabase.from('drawing_winners').insert({
          drawing_id: drawing.id,
          participant_id: participantId,
          username,
        })
      }
      await refresh()
    },
    [eventId, refresh],
  )

  const isAlreadyRegistered = useCallback(() => {
    const token = encodeRegistrationToken(getOrCreateDeviceToken(), eventId)
    return participants.some(
      (p) => p.registration_token === token && (p.status === 'active' || p.status === 'winner'),
    )
  }, [eventId, participants])

  return {
    participants,
    loading,
    error,
    refresh,
    register,
    markWinner,
    isAlreadyRegistered,
    activePlayers: participants.filter((p) => p.status === 'active'),
  }
}
