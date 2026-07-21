-- Optional: enable realtime for sorteos
alter publication supabase_realtime add table public.participants;
alter publication supabase_realtime add table public.drawings;
alter publication supabase_realtime add table public.drawing_winners;
alter publication supabase_realtime add table public.events;
