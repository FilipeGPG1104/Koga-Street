# Koga Street — atualização: carrinho + painel Admin

## 1. Supabase

Como o banco já existe, **não rode `supabase_schema.sql` novamente**.

No Supabase → SQL Editor, execute uma vez:

```text
admin_policies.sql
```

Isso adiciona a permissão para o admin gerenciar avaliações e atualizar pedidos.

## 2. Virar admin

Depois de cadastrar sua conta, execute:

```sql
UPDATE public.profiles
SET is_admin = true
WHERE email = 'SEU_EMAIL';
```

Saia e entre novamente no site.

## 3. Painel Admin

Acesse:

```text
/admin.html
```

O painel possui:

- Produtos
  - listar
  - adicionar
  - editar
  - excluir
  - ativar/ocultar
- Pedidos
  - listar
  - atualizar status
- Avaliações
  - listar
  - publicar/ocultar
  - excluir

## 4. Loja

A página inicial agora possui:

- carrinho persistido no `localStorage`
- contador no header
- seleção de tamanho e quantidade
- detalhe do produto em modal
- adicionar ao carrinho
- comprar agora
- criação de pedidos pendentes no Supabase

A integração real do Pix continua separada e pode ser conectada depois através de uma Edge Function/backend. Não coloque chaves secretas de Pix no frontend.

## 5. Variáveis de ambiente

Localmente, crie `.env` com:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Na Vercel, configure as mesmas duas variáveis em Project → Settings → Environment Variables.

Não envie `.env` para o GitHub.
