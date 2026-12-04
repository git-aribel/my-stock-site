-- Lets you drag items into your own order inside a collection
-- (Admin -> Collections -> Reorder items).
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

-- 1, 2, 3... inside a collection. Items you haven't placed yet (empty)
-- show after the placed ones, newest first.
alter table public.content_items
  add column if not exists collection_position integer;

create index if not exists content_items_collection_order_idx
  on public.content_items (collection_id, collection_position);
