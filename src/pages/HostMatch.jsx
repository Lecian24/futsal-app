// Host a new match.
// Logged-in users only (protected via ProtectedRoute in App.jsx).
//
// On submit we INSERT into the `matches` table. Supabase RLS (row-level security)
// enforces that host_id must equal the authenticated user — so even if someone
// tampered with this form, they couldn't impersonate another host.

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function HostMatch() {
  const { user } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()

  // Default date = today, time = next round hour.
  const now = new Date()
  const defaultDate = now.toISOString().slice(0, 10)
  const defaultTime = `${String((now.getHours() + 1) % 24).padStart(2, '0')}:00`

  const [location, setLocation] = useState('')
  const [date, setDate] = useState(defaultDate)
  const [time, setTime] = useState(defaultTime)
  const [playersNeeded, setPlayersNeeded] = useState(10)
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!location || !date || !time) {
      push('Fill in location, date and time', 'error')
      return
    }
    setBusy(true)

    // Combine date + time into a single timestamp. This uses the user's local
    // timezone and is stored as timestamptz (UTC) in Postgres.
    const match_at = new Date(`${date}T${time}:00`).toISOString()

    const hostName =
      user.user_metadata?.display_name || user.email.split('@')[0]

    const { data, error } = await supabase
      .from('matches')
      .insert({
        host_id: user.id,
        host_name: hostName,
        location: location.trim(),
        match_at,
        players_needed: Number(playersNeeded),
        description: description.trim() || null,
      })
      .select()
      .single()

    setBusy(false)
    if (error) {
      push(error.message, 'error')
      return
    }
    push('Match posted — good luck filling the roster', 'success')
    navigate(`/matches/${data.id}`)
  }

  const inputClass =
    'w-full bg-paper border-2 border-ink/20 px-4 py-3 text-base focus:outline-none focus:border-forest transition-colors'
  const labelClass =
    'block font-mono text-[11px] tracking-widest uppercase text-ink/60 mb-1.5'

  return (
    <div className="max-w-2xl mx-auto px-5 py-12 rise">
      <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-3">
        //host a match
      </div>
      <h1 className="font-display font-black text-5xl leading-none mb-3">
        Set the <span className="italic font-normal text-tangerine">pitch</span>.
      </h1>
      <p className="text-ink/70 mb-10">
        Post the when, where, and how many players. You can accept or decline
        requests from the dashboard.
      </p>

      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block">
          <span className={labelClass}>Location / Venue</span>
          <input
            type="text"
            required
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="e.g. Goals Durban, Court 2"
            className={inputClass}
          />
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className={labelClass}>Date</span>
            <input
              type="date"
              required
              value={date}
              onChange={e => setDate(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>Time</span>
            <input
              type="time"
              required
              value={time}
              onChange={e => setTime(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className={labelClass}>Players needed (total)</span>
          <input
            type="number"
            min={2}
            max={30}
            required
            value={playersNeeded}
            onChange={e => setPlayersNeeded(e.target.value)}
            className={inputClass}
          />
          <span className="block mt-1 font-mono text-[11px] text-ink/50">
            Includes you. For 5-a-side × 2 teams, use 10.
          </span>
        </label>

        <label className="block">
          <span className={labelClass}>Description (optional)</span>
          <textarea
            rows={3}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Skill level, cost per player, parking info…"
            className={inputClass}
          />
        </label>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/matches')}
            className="flex-1 border-2 border-ink/20 py-3 font-mono text-sm tracking-widest uppercase hover:border-rust hover:text-rust transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex-1 bg-forest text-paper py-3 font-mono text-sm tracking-widest uppercase hover:bg-moss transition-colors disabled:opacity-50"
          >
            {busy ? 'Posting…' : 'Post match'}
          </button>
        </div>
      </form>
    </div>
  )
}
