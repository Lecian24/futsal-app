// Landing page.
// Bold editorial hero + a brief "how it works" strip + CTA.
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user } = useAuth()

  return (
    <div className="relative">
      {/* ===== HERO ===== */}
      <section className="max-w-6xl mx-auto px-5 pt-16 pb-20 relative">
        {/* Oversized background word — a magazine-style decorative element */}
        <div
          aria-hidden
          className="absolute top-10 -right-10 font-display font-black text-[14rem] leading-none text-forest/5 select-none pointer-events-none hidden md:block"
        >
          5·A·SIDE
        </div>

        <div className="relative rise">
          <div className="font-mono text-xs tracking-[0.3em] text-tangerine uppercase mb-6">
            Est. 2026 · Indoor Pickup
          </div>
          <h1 className="font-display font-black text-6xl sm:text-7xl md:text-8xl leading-[0.9] tracking-tight max-w-4xl">
            Find your{' '}
            <span className="italic font-normal text-tangerine">five</span>.
            <br />
            Play <span className="underline decoration-tangerine decoration-4 underline-offset-8">tonight</span>.
          </h1>
          <p className="mt-8 max-w-xl text-lg text-ink/70 leading-relaxed">
            A lightweight board for posting and joining indoor soccer matches.
            Hosts pick the court and the time. Players request a spot. You get
            on the pitch.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/matches"
              className="bg-forest text-paper px-7 py-4 font-mono text-sm tracking-widest uppercase hover:bg-moss transition-colors"
            >
              Browse matches →
            </Link>
            {user ? (
              <Link
                to="/host"
                className="border-2 border-ink px-7 py-4 font-mono text-sm tracking-widest uppercase hover:bg-ink hover:text-paper transition-colors"
              >
                Host a game
              </Link>
            ) : (
              <Link
                to="/signup"
                className="border-2 border-ink px-7 py-4 font-mono text-sm tracking-widest uppercase hover:bg-ink hover:text-paper transition-colors"
              >
                Create account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="border-t-2 border-ink/10 bg-cream/40">
        <div className="max-w-6xl mx-auto px-5 py-16">
          <div className="font-mono text-xs tracking-[0.3em] text-moss uppercase mb-8">
            How it works
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { n: '01', t: 'Host posts', d: 'Set the venue, date, time, and how many players you need. Takes 20 seconds.' },
              { n: '02', t: 'Players request', d: 'Anyone with an account can tap "Request to join" on an open match.' },
              { n: '03', t: 'Host decides', d: 'Accept or decline each request. Accepted players are locked in on the roster.' },
            ].map((s, i) => (
              <div key={s.n} className="rise" style={{ animationDelay: `${i * 120 + 200}ms` }}>
                <div className="font-display font-black text-5xl text-tangerine mb-2">{s.n}</div>
                <div className="font-display font-black text-2xl mb-2">{s.t}</div>
                <div className="text-ink/70">{s.d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
