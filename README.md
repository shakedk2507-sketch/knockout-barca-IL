# נוקאאוט 433

## הרצה מקומית
1. `cp .env.example .env.local` ולמלא URL ו-anon key (Supabase → Project Settings → API). לא להשתמש ב-service_role.
2. `npm install && npm run dev`. אדמין: `/admin`.

## הכנות ב-Supabase
- ליצור משתמש ב-Authentication → Users, ולהריץ את ה-insert ל-admin_users עם האימייל שלך.
- להריץ את ה-update של avatar_url / club_logo_url.
- Realtime (לדלג על טבלה שכבר נוספה):
  `alter publication supabase_realtime add table matches, votes, tournaments;`
- לשים תמונות ב-public/players ו-public/clubs בשמות שב-SQL.

## לוודא לפני עלייה לאוויר
- שמות העמודות ב-`src/lib.js` (האובייקט C), וגם `players.name`, `players.club`, `public_leaderboard` (voter_nickname, points).
- unique על votes (match_id, voter_token).
- RLS: הצבעה רק כשהקרב open ושינוי רק כש-allow_vote_change; עדכון tournaments וקריאת audit_log רק לאדמין. ה-upsert עשוי לדרוש גם הרשאת select ל-votes; אם ניתנת לכולם, אפשר לחשב אחוזים מוסתרים, ולכן עדיף RPC להצבעה.

## פריסה ל-Vercel
1. להעלות ל-GitHub.
2. Vercel → Add New Project → לבחור את הריפו (Framework: Vite).
3. להוסיף VITE_SUPABASE_URL ו-VITE_SUPABASE_ANON_KEY ב-Environment Variables.
4. Deploy.
