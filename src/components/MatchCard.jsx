// Reusable card for a match listing.
// Used on the matches list page and (in a compact form) on the dashboard.
import { Link } from 'react-router-dom'

export default function MatchCard({ match, index = 0 }) {
  // Count accepted participants (host is always counted as participant).
  const accepted = (match.participants || []).length
  const spots = match.players_needed
  const full = accepted >= spots
  const fillPct = Math.min(100, (accepted / spots) * 100)

  const when = new Date(match.match_at)
  const dayName = when.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase()
  const dayNum = when.getDate()
  const month = when.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()
  const time = when.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })

  return (
    <Link
      to={`/matches/${match.id}`}
      // Staggered animation on mount — each card appears slightly after the previous.
      className="rise group block bg-paper border-2 border-ink/10 hover:border-forest transition-all p-5 relative"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Date badge in top-left */}
      <div className="flex items-start justify-between gap-4">
        <div className="bg-forest text-paper px-3 py-2 text-center shrink-0">
          <div className="font-mono text-[10px] tracking-widest opacity-70">{dayName}</div>
          <div className="font-display font-black text-2xl leading-none">{dayNum}</div>
          <div className="font-mono text-[10px] tracking-widest opacity-70">{month}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-mono text-[11px] tracking-widest text-tangerine uppercase mb-1">
            {time} · Kickoff
          </div>
          <h3 className="font-display font-black text-xl leading-tight truncate">
            {match.location}
          </h3>
          {match.description && (
            <p className="mt-1 text-sm text-ink/70 line-clamp-2">{match.description}</p>
          )}
        </div>
      </div>

      {/* Roster fill bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest mb-1.5">
          <span className="text-ink/60">Roster</span>
          <span className={full ? 'text-rust' : 'text-forest'}>
            {full ? 'Full' : `${accepted}/${spots}`}
          </span>
        </div>
        <div className="h-1.5 bg-cream overflow-hidden">
          <div
            className={`h-full transition-all ${full ? 'bg-rust' : 'bg-forest'}`}
            style={{ width: `${fillPct}%` }}
          />
        </div>
      </div>

      {/* Hover arrow */}
      <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity font-mono text-xs text-tangerine">
        →
      </div>
    </Link>
  )
}
