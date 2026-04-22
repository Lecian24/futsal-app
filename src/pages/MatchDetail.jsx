// Match detail page. Three personas view this page:
//
// 1. Anonymous visitor  -> sees details, gets prompted to log in to join
// 2. Non-host player    -> can Request to join / Cancel request / sees their status
// 3. Host               -> sees incoming requests with Accept / Decline buttons
//                          and the locked-in roster
//
// Real-time: we subscribe to changes on this match's requests so status updates
// appear instantly without a refresh — when the host accepts a player's request,
// that player sees their status flip to "ACCEPTED" right away.

import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function MatchDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()

  const [match, setMatch] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  // --- Load the match + its requests ---
  useEffect(() => {
    loadAll()
    // Realtime subscription — re-fetch when anything about this match changes.
    const channel = supabase
      .channel(`match-${id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_requests', filter: `match_id=eq.${id}` },
        loadAll
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${id}` },
        loadAll
      )
      .subscribe()
    return () => supabase.removeChannel(channel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function loadAll() {
    const { data: m, error: mErr } = await supabase
      .from('matches')
      .select('*')
      .eq('id', id)
      .single()

    if (mErr || !m) {
      setLoading(false)
      return
    }

    const { data: reqs } = await supabase
      .from('match_requests')
      .select('*')
      .eq('match_id', id)
      .order('created_at', { ascending: true })

    setMatch(m)
    setRequests(reqs || [])
    setLoading(false)
  }

  if (loading) {
    return <div className="py-20 text-center font-mono text-sm text-moss">loading match…</div>
  }
  if (!match) {
    return (
      <div className="max-w-xl mx-auto px-5 py-20 text-center">
        <div className="font-display text-3xl mb-2">Match not found.</div>
        <Link to="/matches" className="text-tangerine underline font-mono text-sm">
          ← Back to all matches
        </Link>
      </div>
    )
  }

  // --- Derived state ---
  const isHost = user?.id === match.host_id
  const myRequest = user ? requests.find(r => r.user_id === user.id) : null
  const acceptedRequests = requests.filter(r => r.status === 'accepted')
  const pendingRequests = requests.filter(r => r.status === 'pending')
  // Total on-roster = host + accepted.
  const rosterCount = 1 + acceptedRequests.length
  const spotsLeft = match.players_needed - rosterCount

  const when = new Date(match.match_at)

  // --- Actions ---
  async function handleRequest() {
    if (!user) { navigate('/login'); return }
    setBusy(true)
    const { error } = await supabase.from('match_requests').insert({
      match_id: match.id,
      user_id: user.id,
      display_name: user.user_metadata?.display_name || user.email.split('@')[0],
      status: 'pending',
    })
    setBusy(false)
    if (error) { push(error.message, 'error'); return }
    push('Request sent — waiting for host', 'info')
  }

  async function handleCancelRequest() {
    if (!myRequest) return
    setBusy(true)
    const { error } = await supabase
      .from('match_requests')
      .delete()
      .eq('id', myRequest.id)
    setBusy(false)
    if (error) { push(error.message, 'error'); return }
    push('Request withdrawn', 'info')
  }

  async function handleDecision(requestId, decision) {
    // decision is 'accepted' or 'declined'
    setBusy(true)
    const { error } = await supabase
      .from('match_requests')
      .update({ status: decision })
      .eq('id', requestId)
    setBusy(false)
    if (error) { push(error.message, 'error'); return }
    push(decision === 'accepted' ? 'Player added to roster' : 'Request declined', 'success')
  }

  async function handleRemoveParticipant(requestId) {
    if (!confirm('Remove this player from the roster?')) return
    setBusy(true)
    const { error } = await supabase
      .from('match_requests')
      .delete()
      .eq('id', requestId)
    setBusy(false)
    if (error) { push(error.message, 'error'); return }
    push('Player removed', 'info')
  }

  async function handleCancelMatch() {
    if (!confirm('Cancel this match? All requests and accepted players will lose their spot.')) return
    setBusy(true)
    const { error } = await supabase.from('matches').delete().eq('id', match.id)
    setBusy(false)
    if (error) { push(error.message, 'error'); return }
    push('Match cancelled', 'info')
    navigate('/matches')
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-10 rise">
      <Link to="/matches" className="inline-block mb-6 font-mono text-xs tracking-widest uppercase text-ink/60 hover:text-forest">
        ← All matches
      </Link>

      {/* ===== HEADER ===== */}
      <div className="grid md:grid-cols-[auto_1fr] gap-6 items-start mb-10">
        {/* Big date block */}
        <div className="bg-forest text-paper p-5 text-center min-w-[120px]">
          <div className="font-mono text-[11px] tracking-widest opacity-70">
            {when.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()}
          </div>
          <div className="font-display font-black text-6xl leading-none my-1">
            {when.getDate()}
          </div>
          <div className="font-mono text-[11px] tracking-widest opacity-70">
            {when.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}
          </div>
          <div className="mt-3 pt-3 border-t border-paper/20 font-mono text-sm">
            {when.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
          </div>
        </div>

        <div>
          <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-2">
            Hosted by {match.host_name}
          </div>
          <h1 className="font-display font-black text-4xl sm:text-5xl leading-none mb-3">
            {match.location}
          </h1>
          {match.description && (
            <p className="text-lg text-ink/70 leading-relaxed">{match.description}</p>
          )}
          <div className="mt-5 flex flex-wrap gap-4 font-mono text-xs tracking-widest uppercase">
            <span className="text-ink/60">
              Roster <span className={spotsLeft <= 0 ? 'text-rust' : 'text-forest'}>
                {rosterCount}/{match.players_needed}
              </span>
            </span>
            <span className="text-ink/60">
              {spotsLeft > 0 ? `${spotsLeft} spot${spotsLeft === 1 ? '' : 's'} open` : 'Full'}
            </span>
          </div>
        </div>
      </div>

      {/* ===== ACTION BAR (player-facing) ===== */}
      {!isHost && (
        <div className="mb-10 border-2 border-ink/10 bg-cream/40 p-5">
          {!user ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-ink/70">Log in to request a spot on this roster.</div>
              <Link
                to="/login"
                className="bg-forest text-paper px-5 py-2.5 font-mono text-xs tracking-widest uppercase hover:bg-moss"
              >
                Log in
              </Link>
            </div>
          ) : myRequest ? (
            <RequestStatusBanner request={myRequest} onCancel={handleCancelRequest} busy={busy} />
          ) : spotsLeft <= 0 ? (
            <div className="font-mono text-sm text-rust">// roster is full</div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-ink/70">
                <span className="font-mono text-[11px] tracking-widest text-tangerine uppercase block mb-0.5">
                  Want in?
                </span>
                Send a request — the host will accept or decline.
              </div>
              <button
                onClick={handleRequest}
                disabled={busy}
                className="bg-forest text-paper px-6 py-3 font-mono text-xs tracking-widest uppercase hover:bg-moss transition-colors disabled:opacity-50"
              >
                Request to join
              </button>
            </div>
          )}
        </div>
      )}

      {/* ===== ROSTER ===== */}
      <section className="mb-10">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display font-black text-3xl">Roster</h2>
          <span className="font-mono text-xs tracking-widest text-ink/50 uppercase">
            {rosterCount} confirmed
          </span>
        </div>
        <div className="space-y-2">
          {/* Host row */}
          <RosterRow name={match.host_name} role="host" />
          {acceptedRequests.map(r => (
            <RosterRow
              key={r.id}
              name={r.display_name}
              role="player"
              // Host can remove a player; player can remove themselves.
              onRemove={
                isHost
                  ? () => handleRemoveParticipant(r.id)
                  : r.user_id === user?.id
                  ? () => handleRemoveParticipant(r.id)
                  : null
              }
            />
          ))}
          {/* Empty slots — visual */}
          {Array.from({ length: Math.max(0, spotsLeft) }).map((_, i) => (
            <div key={`empty-${i}`} className="flex items-center gap-3 p-3 border-2 border-dashed border-ink/15 font-mono text-xs tracking-widest text-ink/40 uppercase">
              · · · open spot
            </div>
          ))}
        </div>
      </section>

      {/* ===== HOST: REQUEST QUEUE ===== */}
      {isHost && (
        <section className="mb-10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display font-black text-3xl">Requests</h2>
            <span className="font-mono text-xs tracking-widest text-ink/50 uppercase">
              {pendingRequests.length} pending
            </span>
          </div>
          {pendingRequests.length === 0 ? (
            <div className="p-5 border-2 border-dashed border-ink/15 font-mono text-sm text-ink/50 text-center">
              No pending requests. Share the link to this page to get players in.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingRequests.map(r => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 p-4 bg-paper border-2 border-ink/10"
                >
                  <div>
                    <div className="font-display font-black text-lg">{r.display_name}</div>
                    <div className="font-mono text-[11px] tracking-widest text-ink/50 uppercase">
                      {new Date(r.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleDecision(r.id, 'declined')}
                      disabled={busy}
                      className="font-mono text-xs tracking-widest uppercase border-2 border-ink/20 px-4 py-2 hover:border-rust hover:text-rust transition-colors disabled:opacity-50"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleDecision(r.id, 'accepted')}
                      disabled={busy || spotsLeft <= 0}
                      className="font-mono text-xs tracking-widest uppercase bg-forest text-paper px-4 py-2 hover:bg-moss transition-colors disabled:opacity-50"
                    >
                      {spotsLeft <= 0 ? 'Roster full' : 'Accept'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Cancel match — host only */}
          <div className="mt-8 pt-6 border-t-2 border-ink/10">
            <button
              onClick={handleCancelMatch}
              className="font-mono text-xs tracking-widest uppercase text-rust hover:underline"
            >
              Cancel this match
            </button>
          </div>
        </section>
      )}
    </div>
  )
}

/* ----- Small sub-components ----- */

function RequestStatusBanner({ request, onCancel, busy }) {
  // Shows the player's current request status with appropriate feedback.
  if (request.status === 'accepted') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] tracking-widest text-forest uppercase block mb-0.5">
            ◆ Accepted
          </span>
          <span className="text-ink/70">You're on the roster. See you on the pitch.</span>
        </div>
        <button
          onClick={onCancel}
          disabled={busy}
          className="font-mono text-xs tracking-widest uppercase border-2 border-ink/20 px-4 py-2 hover:border-rust hover:text-rust transition-colors disabled:opacity-50"
        >
          Leave
        </button>
      </div>
    )
  }
  if (request.status === 'declined') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-[11px] tracking-widest text-rust uppercase block mb-0.5">
            ✕ Declined
          </span>
          <span className="text-ink/70">The host declined this one. Try another match.</span>
        </div>
        <button
          onClick={onCancel}
          disabled={busy}
          className="font-mono text-xs tracking-widest uppercase border-2 border-ink/20 px-4 py-2 hover:border-rust hover:text-rust transition-colors disabled:opacity-50"
        >
          Dismiss
        </button>
      </div>
    )
  }
  // pending
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <span className="font-mono text-[11px] tracking-widest text-tangerine uppercase block mb-0.5">
          · · · Pending
        </span>
        <span className="text-ink/70">Waiting on host to accept your request.</span>
      </div>
      <button
        onClick={onCancel}
        disabled={busy}
        className="font-mono text-xs tracking-widest uppercase border-2 border-ink/20 px-4 py-2 hover:border-rust hover:text-rust transition-colors disabled:opacity-50"
      >
        Withdraw
      </button>
    </div>
  )
}

function RosterRow({ name, role, onRemove }) {
  return (
    <div className="flex items-center justify-between gap-3 p-3 bg-paper border-2 border-ink/10">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 grid place-items-center font-display font-black text-lg ${
          role === 'host' ? 'bg-forest text-paper' : 'bg-cream text-forest'
        }`}>
          {name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="font-semibold">{name}</div>
          {role === 'host' && (
            <div className="font-mono text-[10px] tracking-widest text-tangerine uppercase">
              ◆ Host
            </div>
          )}
        </div>
      </div>
      {onRemove && (
        <button
          onClick={onRemove}
          className="font-mono text-[11px] tracking-widest uppercase text-ink/40 hover:text-rust"
        >
          Remove
        </button>
      )}
    </div>
  )
}
