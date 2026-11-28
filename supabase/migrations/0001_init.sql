-- VerifArnaque — schéma Supabase (facultatif)
-- Principes : signalements et ressources officielles séparés ; RLS stricte ;
-- aucun accès public en écriture ; signalements jamais publiés automatiquement.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Signalements (privés, en attente de modération)
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  received_at timestamptz not null default now(),
  status text not null default 'en_attente_moderation'
    check (status in ('en_attente_moderation', 'valide', 'rejete')),
  input_kind text not null check (input_kind in ('message', 'url', 'sender', 'image')),
  verdict text not null check (verdict in ('TRES_SUSPECT', 'A_VERIFIER', 'AUCUN_SIGNAL_EVIDENT', 'INCONCLUSIF')),
  signal_types text[] not null default '{}',
  domains text[] not null default '{}',
  country char(2),
  redacted_text text not null check (char_length(redacted_text) <= 3000),
  moderated_at timestamptz,
  moderator_note text
);

alter table public.reports enable row level security;
alter table public.reports force row level security;
-- Aucune politique pour anon / authenticated : seuls le rôle de service (serveur)
-- et les administrateurs peuvent lire ou écrire. Rien n'est lisible publiquement.
revoke all on public.reports from anon, authenticated;

-- ---------------------------------------------------------------------
-- Ressources officielles (lecture publique, écriture réservée)
-- ---------------------------------------------------------------------
create table if not exists public.official_resources (
  id text primary key,
  country char(2) not null,
  name text not null,
  description text not null,
  url text not null check (url like 'https://%'),
  phone text,
  source_name text not null,
  source_url text not null check (source_url like 'https://%'),
  last_verified date not null,
  situations text[] not null default '{}'
);

alter table public.official_resources enable row level security;
alter table public.official_resources force row level security;
create policy "lecture publique des ressources officielles"
  on public.official_resources for select
  to anon, authenticated
  using (true);
-- Aucune politique insert/update/delete : le public ne peut jamais modifier ces données.
revoke insert, update, delete on public.official_resources from anon, authenticated;
