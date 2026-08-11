-- KOGA STREET — políticas adicionais para o painel Admin.
-- Execute este arquivo UMA vez no Supabase SQL Editor depois de já ter criado as tabelas.

-- Admin pode ver, publicar/ocultar e excluir qualquer avaliação.
drop policy if exists "Admin gerencia feedbacks" on public.feedbacks;
create policy "Admin gerencia feedbacks"
  on public.feedbacks
  for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  );

-- Admin pode atualizar pedidos. A política original de SELECT continua valendo.
drop policy if exists "Admin gerencia todos os pedidos" on public.orders;
create policy "Admin gerencia todos os pedidos"
  on public.orders
  for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_admin = true
    )
  );
