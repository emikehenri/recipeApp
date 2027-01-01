# RecipeRealm

A responsive recipe search and meal planning app built with React, Vite,
Tailwind CSS, Supabase, Spoonacular, and Gemini.

## Features

- Spoonacular recipe search and details
- Google sign-in with Supabase Auth
- Saved recipes stored per user
- Daily meal log and calorie goals
- Gemini meal assistant with safety guidance

## Development

```powershell
npm install
npm run dev
```

Create a Supabase project, configure Google OAuth, and set these Vite
environment variables:

```text
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Deploy the Supabase Edge Functions and keep API keys in Supabase secrets:

```text
SPOONACULAR_API_KEY
GEMINI_API_KEY
```
