// Invisible component that runs in the background for logged-in users.
// It subscribes to changes on their match_requests and pops a toast when the
// host accepts or declines them — this is the "notification on request decision"
// feature from the requirements.
//
// Also: if a host sees a new pending request come in, they get a toast too.

import { useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function NotificationWatcher() {
  const { user } = useAuth()
  const { push } = useToast()
  // Track previous statuses so we only notify on ACTUAL changes, not on initial load.
  const seenStatuses = useRef({})
  // Keep the set of match IDs the user hosts, for the "new request" notification.
  const hostedMatchIds = useRef(new Set())

  useEffect(() => {
    if (!user) {
      seenStatuses.current = {}
      hostedMatchIds.current = new Set()
      return
    }

    // 1) Seed: fetch existing hosted match ids and existing request statuses
    //    so we don't flood the user with notifications on first load.
    async function seed() {
      const { data: myMatches } = await supabase
        .from('matches')
        .select('id')
        .eq('host_id', user.id)
      hostedMatchIds.current = new Set((myMatches || []).map(m => m.id))

      const { data: myRequests } = await supabase
        .from('match_requests')
        .select('id, status')
        .eq('user_id', user.id)
      ;(myRequests || []).forEach(r => { seenStatuses.current[r.id] = r.status })
    }
    seed()

    // 2) Watch for changes on match_requests (both mine and those on my matches)
    const channel = supabase
      .channel(`notify-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_requests' },
        payload => {
          const row = payload.new || payload.old
          if (!row) return

          // --- Player-facing: my request's status changed ---
          if (row.user_id === user.id) {
            if (payload.eventType === 'UPDATE') {
              const oldStatus = seenStatuses.current[row.id]
              if (oldStatus !== row.status) {
                if (row.status === 'accepted') {
                  push('🟢 Your request was accepted!', 'success')
                } else if (row.status === 'declined') {
                  push('Your request was declined', 'error')
                }
                seenStatuses.current[row.id] = row.status
              }
            } else if (payload.eventType === 'INSERT') {
              seenStatuses.current[row.id] = row.status
            }
          }

          // --- Host-facing: new request on one of my matches ---
          if (
            payload.eventType === 'INSERT' &&
            row.user_id !== user.id &&
            hostedMatchIds.current.has(row.match_id)
          ) {
            push(`New request from ${row.display_name}`, 'info')
          }
        }
      )
      // Also watch for matches being added (if user becomes a host mid-session).
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matches', filter: `host_id=eq.${user.id}` },
        payload => {
          if (payload.new?.id) hostedMatchIds.current.add(payload.new.id)
        }
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [user, push])

  return null // invisible
}
