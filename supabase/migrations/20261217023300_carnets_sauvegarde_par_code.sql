-- Sauvegarde des favoris et du passeport, sans compte : un code secret de 16 caractères.
-- Seule l'empreinte du code est stockée. La table est fermée ; tout passe par les 3 fonctions.
create table public.carnets (
  empreinte bytea primary key,
  favoris text[] not null default '{}',
  cuisines text[] not null default '{}',
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
alter table public.carnets enable row level security;
revoke all on public.carnets from anon, authenticated;

create function public.carnet_ids_ok(l text[]) returns boolean
language sql immutable set search_path = '' as $$
  select l is not null and cardinality(l) <= 1000
    and coalesce((select bool_and(x is not null and x ~ '^[a-z0-9-]{1,40}$') from unnest(l) x), true)
$$;
alter table public.carnets add constraint ids_valides
  check (public.carnet_ids_ok(favoris) and public.carnet_ids_ok(cuisines));

create function public.carnet_empreinte(p_code text) returns bytea
language sql immutable set search_path = '' as $$
  select sha256(convert_to(regexp_replace(upper(coalesce(p_code,'')), '[^A-Z0-9]', '', 'g'), 'UTF8'))
$$;

create function public.carnet_creer(p_favoris text[], p_cuisines text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; o bytea := extensions.gen_random_bytes(16); c text := '';
begin
  for i in 0..15 loop c := c || substr(a, get_byte(o, i) % 32 + 1, 1); end loop;
  insert into public.carnets(empreinte, favoris, cuisines)
  values (public.carnet_empreinte(c), p_favoris, p_cuisines);
  return c;
end $$;

create function public.carnet_lire(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('favoris', favoris, 'cuisines', cuisines)
  from public.carnets where empreinte = public.carnet_empreinte(p_code)
$$;

create function public.carnet_ecrire(p_code text, p_favoris text[], p_cuisines text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.carnets set favoris = p_favoris, cuisines = p_cuisines, maj_le = now()
  where empreinte = public.carnet_empreinte(p_code);
  return found;
end $$;

revoke execute on function public.carnet_ids_ok(text[]), public.carnet_empreinte(text) from public, anon, authenticated;
revoke execute on function public.carnet_creer(text[],text[]), public.carnet_lire(text), public.carnet_ecrire(text,text[],text[]) from public, authenticated;
grant execute on function public.carnet_creer(text[],text[]), public.carnet_lire(text), public.carnet_ecrire(text,text[],text[]) to anon;
