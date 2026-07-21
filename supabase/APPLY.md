# Cómo aplicar la base de datos

1. Abre el [SQL Editor](https://supabase.com/dashboard/project/uxtnwlolwbcrvybzysrd/sql/new) del proyecto.
2. Pega y ejecuta el contenido de `supabase/migrations/20260720_init_saas.sql`.
3. (Opcional) Ejecuta `supabase/migrations/20260720_realtime.sql`.
4. Authentication → Providers: activa Email, Google, Discord, Facebook.
5. Authentication → URL Configuration:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000/auth/callback`
