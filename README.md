# PITCH — Indoor Soccer Pickup

A full-stack web app where users host and join indoor soccer (futsal) matches.
Built with **React + Vite + TailwindCSS** on the frontend and **Supabase**
(Postgres + Auth + Realtime) as the backend.

- Sign up / log in with email & password (sessions persist)
- Host a match (location, date, time, players needed, description)
- Browse upcoming matches, filter by location & date
- Request to join a match
- Host can accept or decline requests
- Accepted players show up on the roster
- Realtime toast notifications when a host accepts/declines, or when a new
  request comes in on your match

---

## Project structure

```
futsal-app/
├── .env.example            # template for your Supabase credentials
├── .gitignore
├── index.html              # Vite entry (the <div id="root"> lives here)
├── package.json
├── postcss.config.js       # Tailwind + autoprefixer setup
├── tailwind.config.js      # color palette & font definitions
├── vite.config.js
└── src/
    ├── main.jsx            # React bootstrap
    ├── App.jsx             # Router + provider wiring
    ├── index.css           # Tailwind directives + base styles
    ├── lib/
    │   └── supabase.js     # Supabase client (single instance, reused)
    ├── context/
    │   ├── AuthContext.jsx     # user session + signUp/signIn/signOut
    │   └── ToastContext.jsx    # toast notification system
    ├── components/
    │   ├── Navbar.jsx
    │   ├── ProtectedRoute.jsx
    │   ├── MatchCard.jsx
    │   └── NotificationWatcher.jsx  # background toast on accept/decline
    └── pages/
        ├── Home.jsx
        ├── Login.jsx
        ├── Signup.jsx
        ├── Matches.jsx         # list + filter
        ├── MatchDetail.jsx     # request to join, accept/decline (host)
        ├── HostMatch.jsx       # create a match
        └── Dashboard.jsx       # my hosted matches + my requests
```

Built with care. Good luck on the pitch.
