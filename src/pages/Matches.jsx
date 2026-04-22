// Matches list page.
// - Pulls all upcoming matches from Supabase
// - Supports filtering by location (text search) and date
// - Renders each match via <MatchCard />
//
// Data shape returned from Supabase:
//   matches: { id, host_id, host_name, location, match_at, players_needed, description, created_at }
//   participants: accepted users, pulled from match_requests where status='accepted'
//
// We fetch both and join them in JS — simple and good enough at this scale.

import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import MatchCard from '../components/MatchCard'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Matches() {
  const { user } = useAuth()
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)

  // Filter state
  const [locationQuery, setLocationQuery] = useState('')
  const [dateFilter, setDateFilter] = useState('') // 'YYYY-MM-DD' or ''

  useEffect(() => {
    loadMatches()

    // Realtime: if anyone adds/removes a match or a request, refresh.
    const channel = supabase
      .channel('matches-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, loadMatches)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_requests' }, loadMatches)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function loadMatches() {
    setLoading(true)
    // Only show matches in the future (or starting within the last 2 hours).
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()

    const { data: matchRows, error } = await supabase
      .from('matches')
      .select('*')
      .gte('match_at', cutoff)
      .order('match_at', { ascending: true })

    if (error) {
      console.error(error)
      setLoading(false)
      return
    }

    // Pull accepted requests for these matches in one query.
    const matchIds = (matchRows || []).map(m => m.id)
    let requests = []
    if (matchIds.length) {
      const { data: reqRows } = await supabase
        .from('match_requests')
        .select('*')
        .in('match_id', matchIds)
        .eq('status', 'accepted')
      requests = reqRows || []
    }

    // Attach participants to each match (host is always a participant).
    const withParticipants = (matchRows || []).map(m => {
      const accepted = requests.filter(r => r.match_id === m.id)
      return {
        ...m,
        participants: [
          { user_id: m.host_id, display_name: m.host_name, is_host: true },
          ...accepted.map(r => ({
            user_id: r.user_id,
            display_name: r.display_name,
            is_host: false,
          })),
        ],
      }
    })

    setMatches(withParticipants)
    setLoading(false)
  }

  // Apply filters in-memory (cheap, avoids re-querying).
  const filtered = useMemo(() => {
    return matches.filter(m => {
      if (locationQuery && !m.location.toLowerCase().includes(locationQuery.toLowerCase())) {
        return false
      }
      if (dateFilter) {
        const matchDate = new Date(m.match_at).toISOString().slice(0, 10)
        if (matchDate !== dateFilter) return false
      }
      return true
    })
  }, [matches, locationQuery, dateFilter])

  return (
    <div className="max-w-6xl mx-auto px-5 py-10">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-2">
            //upcoming
          </div>
          <h1 className="font-display font-black text-5xl leading-none">Matches</h1>
        </div>
        {user && (
          <Link
            to="/host"
            className="bg-forest text-paper px-6 py-3 font-mono text-sm tracking-widest uppercase hover:bg-moss transition-colors"
          >
            + Host a match
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-cream/60 border-2 border-ink/10 p-4 mb-8 grid sm:grid-cols-[1fr_auto_auto] gap-3">
        <label className="block">
          <span className="block font-mono text-[10px] tracking-widest uppercase text-ink/60 mb-1">
            Location
          </span>
          <input
            type="text"
            value={locationQuery}
            onChange={e => setLocationQuery(e.target.value)}
            placeholder="Search venue…"
            className="w-full bg-paper border-2 border-ink/15 px-3 py-2 text-sm focus:outline-none focus:border-forest"
          />
        </label>
        <label className="block">
          <span className="block font-mono text-[10px] tracking-widest uppercase text-ink/60 mb-1">
            Date
          </span>
          <input
            type="date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            className="bg-paper border-2 border-ink/15 px-3 py-2 text-sm focus:outline-none focus:border-forest"
          />
        </label>
        <button
          onClick={() => { setLocationQuery(''); setDateFilter('') }}
          className="self-end font-mono text-xs tracking-widest uppercase border-2 border-ink/20 px-4 py-2 hover:border-rust hover:text-rust transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Results */}
      {loading ? (
        <div className="py-20 text-center font-mono text-sm text-moss">loading matches…</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center border-2 border-dashed border-ink/20">
          <div className="font-mono text-xs tracking-widest text-ink/50 uppercase mb-2">
            //empty
          </div>
          <div className="font-display text-2xl">
            {matches.length === 0 ? 'No matches posted yet.' : 'Nothing matches those filters.'}
          </div>
          {user && matches.length === 0 && (
            <Link to="/host" className="inline-block mt-4 text-tangerine underline font-mono text-sm">
              Be the first to host →
            </Link>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m, i) => <MatchCard key={m.id} match={m} index={i} />)}
        </div>
      )}
    </div>
  )
}
