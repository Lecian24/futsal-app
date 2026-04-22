// Personal dashboard.
// Two sections:
//   1. Matches I'm hosting (with a count of pending requests as a nudge)
//   2. Matches I've requested to join (with my status)

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()
  const [hosted, setHosted] = useState([])
  const [joined, setJoined] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
    // Refresh on request changes so pending counts stay live.
    const channel = supabase
      .channel('dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_requests' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, load)
      .subscribe()
    return () => supabase.removeChannel(channel)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function load() {
    if (!user) return
    setLoading(true)

    // Matches I'm hosting
    const { data: myMatches } = await supabase
      .from('matches')
      .select('*')
      .eq('host_id', user.id)
      .order('match_at', { ascending: true })

    // Pending-request counts for each of my matches
    const hostedIds = (myMatches || []).map(m => m.id)
    let pendingByMatch = {}
    if (hostedIds.length) {
      const { data: reqs } = await supabase
        .from('match_requests')
        .select('match_id, status')
        .in('match_id', hostedIds)
      ;(reqs || []).forEach(r => {
        if (r.status === 'pending') {
          pendingByMatch[r.match_id] = (pendingByMatch[r.match_id] || 0) + 1
        }
      })
    }
    setHosted(
      (myMatches || []).map(m => ({ ...m, pendingCount: pendingByMatch[m.id] || 0 }))
    )

    // Matches I've requested to join
    const { data: myReqs } = await supabase
      .from('match_requests')
      .select('*, matches(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    // Filter out requests whose match was deleted.
    setJoined((myReqs || []).filter(r => r.matches))

    setLoading(false)
  }

  return (
    <div className="max-w-5xl mx-auto px-5 py-10">
      <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-2">
        //dashboard
      </div>
      <h1 className="font-display font-black text-5xl leading-none mb-10">My matches</h1>

      {loading ? (
        <div className="py-16 text-center font-mono text-sm text-moss">loading…</div>
      ) : (
        <>
          {/* Hosting */}
          <section className="mb-12">
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-black text-3xl">Hosting</h2>
              <Link
                to="/host"
                className="font-mono text-xs tracking-widest uppercase text-tangerine hover:underline"
              >
                + Host another
              </Link>
            </div>
            {hosted.length === 0 ? (
              <EmptyHint text="You haven't hosted any matches yet." cta="Host one →" to="/host" />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {hosted.map(m => (
                  <Link
                    key={m.id}
                    to={`/matches/${m.id}`}
                    className="block border-2 border-ink/10 bg-paper p-4 hover:border-forest transition-colors"
                  >
                    <div className="font-mono text-[11px] tracking-widest text-tangerine uppercase mb-1">
                      {formatWhen(m.match_at)}
                    </div>
                    <div className="font-display font-black text-xl leading-tight">
                      {m.location}
                    </div>
                    {m.pendingCount > 0 ? (
                      <div className="mt-3 inline-block bg-tangerine text-paper px-2.5 py-1 font-mono text-[10px] tracking-widest uppercase">
                        ● {m.pendingCount} pending request{m.pendingCount === 1 ? '' : 's'}
                      </div>
                    ) : (
                      <div className="mt-3 font-mono text-[11px] text-ink/50">
                        No pending requests
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Requested */}
          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display font-black text-3xl">Joined / Requested</h2>
              <Link
                to="/matches"
                className="font-mono text-xs tracking-widest uppercase text-tangerine hover:underline"
              >
                Browse matches →
              </Link>
            </div>
            {joined.length === 0 ? (
              <EmptyHint text="You haven't requested any matches yet." cta="Find one →" to="/matches" />
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {joined.map(r => (
                  <Link
                    key={r.id}
                    to={`/matches/${r.matches.id}`}
                    className="block border-2 border-ink/10 bg-paper p-4 hover:border-forest transition-colors"
                  >
                    <div className="font-mono text-[11px] tracking-widest text-tangerine uppercase mb-1">
                      {formatWhen(r.matches.match_at)}
                    </div>
                    <div className="font-display font-black text-xl leading-tight">
                      {r.matches.location}
                    </div>
                    <div className="mt-3">
                      <StatusPill status={r.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function formatWhen(iso) {
  const d = new Date(iso)
  return d.toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).toUpperCase()
}

function StatusPill({ status }) {
  const map = {
    pending:  { label: '· · · Pending',  cls: 'bg-cream text-ink/70' },
    accepted: { label: '◆ Accepted',      cls: 'bg-forest text-paper' },
    declined: { label: '✕ Declined',      cls: 'bg-rust text-paper' },
  }
  const s = map[status] || map.pending
  return (
    <span className={`inline-block px-2.5 py-1 font-mono text-[10px] tracking-widest uppercase ${s.cls}`}>
      {s.label}
    </span>
  )
}

function EmptyHint({ text, cta, to }) {
  return (
    <div className="p-6 border-2 border-dashed border-ink/20 text-center">
      <div className="text-ink/60 mb-2">{text}</div>
      <Link to={to} className="font-mono text-xs tracking-widest uppercase text-tangerine hover:underline">
        {cta}
      </Link>
    </div>
  )
}
