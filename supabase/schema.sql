-- =====================================================================
-- Зоог — Supabase өгөгдлийн сангийн бүтэц
-- Supabase Dashboard → SQL Editor дээр энэ файлыг бүтнээр нь ажиллуулна.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ХҮСНЭГТҮҮД
-- ---------------------------------------------------------------------

-- 1) profiles: auth.users-тэй 1:1. Хэрэглэгчийн нэр, утас, эрх (role).
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        text not null default 'user' check (role in ('user', 'admin')),
  created_at  timestamptz not null default now()
);

-- 2) categories: хоолны ангилал (Бургер, Пицца, Монгол хоол ...)
create table public.categories (
  id    bigint generated always as identity primary key,
  name  text not null unique
);

-- 3) restaurants: ресторан бүрийн мэдээлэл, байршил (lat/lng), зураг
create table public.restaurants (
  id            bigint generated always as identity primary key,
  name          text not null,
  description   text,
  address       text,
  phone         text,
  image_url     text,
  lat           double precision,
  lng           double precision,
  open_time     time,
  close_time    time,
  price_level   smallint not null default 2 check (price_level between 1 and 3),
  delivery_fee  integer not null default 3000 check (delivery_fee >= 0),
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- 4) restaurant_categories: restaurants <-> categories  (N:M холбоо)
create table public.restaurant_categories (
  restaurant_id  bigint not null references public.restaurants(id) on delete cascade,
  category_id    bigint not null references public.categories(id)  on delete cascade,
  primary key (restaurant_id, category_id)
);

-- 5) menu_items: ресторан 1 — N хоол  (1:N холбоо)
create table public.menu_items (
  id             bigint generated always as identity primary key,
  restaurant_id  bigint not null references public.restaurants(id) on delete cascade,
  name           text not null,
  description    text,
  price          integer not null check (price > 0),
  image_url      text,
  is_available   boolean not null default true,
  created_at     timestamptz not null default now()
);

-- 6) orders: хэрэглэгч 1 — N захиалга, ресторан 1 — N захиалга
--    status: pending → paid → preparing → delivering → delivered (эсвэл cancelled)
create table public.orders (
  id                bigint generated always as identity primary key,
  user_id           uuid   not null references public.profiles(id) on delete cascade,
  restaurant_id     bigint not null references public.restaurants(id),
  status            text   not null default 'pending'
                    check (status in ('pending','paid','preparing','delivering','delivered','cancelled')),
  subtotal          integer not null default 0,
  delivery_fee      integer not null default 0,
  total             integer not null default 0,
  delivery_address  text   not null,
  delivery_lat      double precision not null,
  delivery_lng      double precision not null,
  courier_lat       double precision,
  courier_lng       double precision,
  phone             text   not null,
  note              text,
  created_at        timestamptz not null default now()
);

-- 7) order_items: orders <-> menu_items  (N:M холбоо, тоо ширхэг + үнэтэй)
create table public.order_items (
  id            bigint generated always as identity primary key,
  order_id      bigint  not null references public.orders(id) on delete cascade,
  menu_item_id  bigint  not null references public.menu_items(id),
  quantity      integer not null check (quantity > 0),
  unit_price    integer not null check (unit_price > 0)
);

-- 8) order_status_history: захиалгын явцын түүх (хүргэлтийн timeline)
create table public.order_status_history (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  status      text   not null,
  created_at  timestamptz not null default now()
);

create index on public.menu_items (restaurant_id);
create index on public.orders (user_id);
create index on public.orders (restaurant_id);
create index on public.order_items (order_id);
create index on public.order_status_history (order_id);

-- ---------------------------------------------------------------------
-- 2. ТУСЛАХ ФУНКЦУУД БА TRIGGER-ҮҮД
-- ---------------------------------------------------------------------

-- Одоогийн хэрэглэгч админ эсэхийг шалгана. RLS бодлогод ашиглана.
-- security definer: profiles-ийн RLS-ийг тойрч уншина (давталт үүсэхээс сэргийлнэ).
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Шинэ хэрэглэгч бүртгүүлэхэд profiles мөр автоматаар үүснэ.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Энгийн хэрэглэгч өөрийгөө админ болгож чадахгүй байх хамгаалалт.
create or replace function public.prevent_role_change()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- auth.uid() null = SQL Editor-оос (сервер талаас) ажиллуулж байна → зөвшөөрнө
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    raise exception 'Эрх өөрчлөх зөвшөөрөлгүй';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Захиалгын төлөв өөрчлөгдөх бүрт түүхэнд бичнэ.
create or replace function public.log_order_status()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status) values (new.id, new.status);
  end if;
  return new;
end;
$$;

create trigger orders_log_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- Захиалга үүсгэх функц. Үнийг frontend-ээс биш, өгөгдлийн сангаас тооцно
-- (хэрэглэгч үнийг өөрчилж хуурах боломжгүй).
-- p_items жишээ: [{"menu_item_id": 1, "quantity": 2}, ...]
create or replace function public.place_order(
  p_restaurant_id bigint,
  p_items         jsonb,
  p_address       text,
  p_lat           double precision,
  p_lng           double precision,
  p_phone         text,
  p_note          text default null
)
returns bigint
language plpgsql security definer set search_path = public
as $$
declare
  v_order_id  bigint;
  v_fee       integer;
  v_subtotal  integer := 0;
  v_item      jsonb;
  v_price     integer;
  v_qty       integer;
begin
  if auth.uid() is null then
    raise exception 'Нэвтэрсэн байх шаардлагатай';
  end if;

  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Сагс хоосон байна';
  end if;

  select delivery_fee into v_fee
  from restaurants where id = p_restaurant_id and is_active;
  if v_fee is null then
    raise exception 'Ресторан олдсонгүй';
  end if;

  insert into orders (user_id, restaurant_id, delivery_address, delivery_lat, delivery_lng, phone, note, delivery_fee)
  values (auth.uid(), p_restaurant_id, p_address, p_lat, p_lng, p_phone, p_note, v_fee)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 50 then
      raise exception 'Тоо ширхэг буруу байна';
    end if;

    select price into v_price
    from menu_items
    where id = (v_item->>'menu_item_id')::bigint
      and restaurant_id = p_restaurant_id
      and is_available;
    if v_price is null then
      raise exception 'Хоол олдсонгүй эсвэл дууссан байна';
    end if;

    insert into order_items (order_id, menu_item_id, quantity, unit_price)
    values (v_order_id, (v_item->>'menu_item_id')::bigint, v_qty, v_price);

    v_subtotal := v_subtotal + v_price * v_qty;
  end loop;

  update orders
  set subtotal = v_subtotal, total = v_subtotal + v_fee
  where id = v_order_id;

  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (бүх хүснэгтэд)
-- ---------------------------------------------------------------------
alter table public.profiles             enable row level security;
alter table public.categories           enable row level security;
alter table public.restaurants          enable row level security;
alter table public.restaurant_categories enable row level security;
alter table public.menu_items           enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;

-- profiles: өөрийнхөө профайлыг харж/засна, админ бүгдийг харна
create policy "profiles: own select" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles: own update" on public.profiles
  for update using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- categories / restaurants / restaurant_categories / menu_items:
-- бүх хүн (зочин ч) уншина, зөвхөн админ өөрчилнө
create policy "categories: public read" on public.categories
  for select using (true);
create policy "categories: admin write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "restaurants: public read" on public.restaurants
  for select using (is_active or public.is_admin());
create policy "restaurants: admin write" on public.restaurants
  for all using (public.is_admin()) with check (public.is_admin());

create policy "restaurant_categories: public read" on public.restaurant_categories
  for select using (true);
create policy "restaurant_categories: admin write" on public.restaurant_categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "menu_items: public read" on public.menu_items
  for select using (true);
create policy "menu_items: admin write" on public.menu_items
  for all using (public.is_admin()) with check (public.is_admin());

-- orders: хэрэглэгч зөвхөн өөрийн захиалгыг харна.
-- Захиалгыг place_order() функцээр үүсгэнэ, төлөвийг зөвхөн админ өөрчилнө.
create policy "orders: own select" on public.orders
  for select using (user_id = auth.uid() or public.is_admin());
create policy "orders: admin update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());
create policy "orders: admin delete" on public.orders
  for delete using (public.is_admin());

-- order_items / order_status_history: эцэг захиалга нь өөрийнх бол харна
create policy "order_items: own select" on public.order_items
  for select using (
    exists (select 1 from public.orders o
            where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
  );

create policy "order_status_history: own select" on public.order_status_history
  for select using (
    exists (select 1 from public.orders o
            where o.id = order_id and (o.user_id = auth.uid() or public.is_admin()))
  );

-- ---------------------------------------------------------------------
-- 4. STORAGE (зургийн bucket)
-- ---------------------------------------------------------------------
-- 2MB хүртэл, зөвхөн jpg/png/webp зураг
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "images: public read" on storage.objects
  for select using (bucket_id = 'images');
create policy "images: admin insert" on storage.objects
  for insert with check (bucket_id = 'images' and public.is_admin());
create policy "images: admin update" on storage.objects
  for update using (bucket_id = 'images' and public.is_admin());
create policy "images: admin delete" on storage.objects
  for delete using (bucket_id = 'images' and public.is_admin());

-- ---------------------------------------------------------------------
-- 5. REALTIME — захиалгын төлөв шууд шинэчлэгдэхэд
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.orders;
