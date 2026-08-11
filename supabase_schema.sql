-- =============================================================================
-- KOGA STREET — SCHEMA SUPABASE
-- Cole isso no SQL Editor do seu projeto Supabase (Database > SQL Editor > New query)
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1) PERFIS DE USUÁRIO (estende a tabela auth.users nativa do Supabase)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- cria o perfil automaticamente quando alguém se cadastra
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 2) PRODUTOS
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tag text,
  price numeric(10,2) not null,
  sizes text[] not null default '{}',
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3) PEDIDOS (para os pagamentos via Pix)
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  product_id uuid references public.products(id),
  size text,
  quantity int not null default 1,
  total numeric(10,2) not null,
  status text not null default 'pending', -- pending | paid | shipped | canceled
  pix_txid text,        -- id da transação Pix (quando você integrar o provedor)
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4) FEEDBACKS
-- ---------------------------------------------------------------------------
create table public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  name text not null,
  rating int not null check (rating between 1 and 5),
  text text not null,
  approved boolean not null default true, -- vira false se quiser moderar antes de mostrar
  created_at timestamptz not null default now()
);

-- =============================================================================
-- 5) SEGURANÇA (Row Level Security) — essencial, não pule isso
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.feedbacks enable row level security;

-- PROFILES: cada um só vê/edita o próprio perfil; admin vê todos
create policy "Usuário vê o próprio perfil"
  on public.profiles for select using (auth.uid() = id);
create policy "Usuário edita o próprio perfil"
  on public.profiles for update using (auth.uid() = id);

-- PRODUCTS: todo mundo pode ver produtos ativos; só admin cria/edita/apaga
create policy "Qualquer um vê produtos ativos"
  on public.products for select using (active = true);
create policy "Admin gerencia produtos"
  on public.products for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- ORDERS: usuário só vê os próprios pedidos; admin vê todos
create policy "Usuário vê os próprios pedidos"
  on public.orders for select using (auth.uid() = user_id);
create policy "Usuário cria pedido para si mesmo"
  on public.orders for insert with check (auth.uid() = user_id);
create policy "Admin gerencia todos os pedidos"
  on public.orders for all using (
    exists (select 1 from public.profiles where id = auth.uid() and is_admin = true)
  );

-- FEEDBACKS: todo mundo pode ler os aprovados; usuário logado pode postar o seu
create policy "Qualquer um lê feedbacks aprovados"
  on public.feedbacks for select using (approved = true);
create policy "Usuário logado envia feedback"
  on public.feedbacks for insert with check (auth.uid() = user_id);

-- =============================================================================
-- 6) Como virar admin (você, o dono da loja)
-- Depois de criar sua conta pelo site, rode isso trocando o e-mail:
-- =============================================================================
-- update public.profiles set is_admin = true where email = 'seu-email@exemplo.com';
