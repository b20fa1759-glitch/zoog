-- =====================================================================
-- Зоог — Хамгаалалт-2: төлбөрийн хүснэгт
-- Supabase → SQL Editor дээр НЭГ удаа ажиллуулна (schema.sql-ийн дараа).
-- =====================================================================

-- 9) payments: захиалга 1 — N төлбөрийн оролдлого.
--    Botxon (QPay) нэхэмжлэх бүр нэг мөр. Webhook эсвэл шалгалтаар status = 'paid' болно.
create table if not exists public.payments (
  id            bigint generated always as identity primary key,
  order_id      bigint not null references public.orders(id) on delete cascade,
  user_id       uuid   not null references public.profiles(id) on delete cascade,
  provider      text   not null default 'qpay',             -- Botxon-оор дамжсан QPay
  provider_ref  text   unique,                       -- Botxon invoice id
  amount        integer not null check (amount > 0), -- төгрөгөөр
  currency      text   not null default 'MNT',
  status        text   not null default 'pending'
                check (status in ('pending', 'paid', 'failed', 'expired')),
  created_at    timestamptz not null default now(),
  paid_at       timestamptz
);

create index if not exists payments_order_id_idx on public.payments (order_id);
create index if not exists payments_user_id_idx on public.payments (user_id);

alter table public.payments enable row level security;

-- Хэрэглэгч зөвхөн өөрийн төлбөрийг, админ бүгдийг харна.
-- INSERT/UPDATE бодлого БАЙХГҮЙ: төлбөрийг зөвхөн Edge Function (service_role)
-- бичнэ. Ингэснээр хэрэглэгч "төлсөн" гэж өөрөө тэмдэглэж хуурах боломжгүй.
drop policy if exists "payments: own select" on public.payments;
create policy "payments: own select" on public.payments
  for select using (user_id = auth.uid() or public.is_admin());

grant select on public.payments to authenticated;
grant all on public.payments to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Төлбөрийн өөрчлөлтийг админ самбарт шууд харуулахад
do $$
begin
  alter publication supabase_realtime add table public.payments;
exception when duplicate_object then null;
end $$;
