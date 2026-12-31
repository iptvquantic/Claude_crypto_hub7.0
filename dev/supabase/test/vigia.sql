-- Vigia dos sistemas (migração 07). Usa o pg_net de mentira criado em render.sql.
do $$
declare r record; antes int;
begin
  if (select string_agg(id, ',' order by id) from private.vigia where ativo) <> 'licitafacil,meu-caixa,nexus-calendar,nexusgov' then raise exception 'sementes'; end if;
  if exists (select 1 from private.vigia where url !~ '^https://') then raise exception 'só https'; end if;
  if not (select relrowsecurity from pg_class where oid = 'private.vigia'::regclass) then raise exception 'RLS'; end if;
  delete from private.vigia; delete from net._http_response;
  insert into private.vigia (id, url, espera, horas) values ('a', 'https://a.app/health', '"db":true', 2);
  select count(*) into antes from net._pedidos;

  -- primeira vez: consulta; 30 min depois: lê a resposta certa e não consulta de novo antes de 2 h
  perform private.vigiar('2026-12-31 12:11:00+00');
  select * into r from private.vigia where id = 'a';
  if r.ultimo_req is null or (select count(*) from net._pedidos) <> antes + 1 then raise exception 'primeira consulta'; end if;
  insert into net._http_response (id, status_code, content, created) values (r.ultimo_req, 200, '{"db":true}', '2026-12-31 12:11:02+00');
  perform private.vigiar('2026-12-31 12:41:00+00');
  select * into r from private.vigia where id = 'a';
  if r.ok_em <> '2026-12-31 12:11:02+00' or r.falhas <> 0 or r.ultimo_erro is not null or r.ultimo_req is not null or (select count(*) from net._pedidos) <> antes + 1 then raise exception 'resposta certa: %', r; end if;
  -- 2 h depois: consulta de novo; banco fora → conta a falha e tenta outra vez em 30 min, até voltar
  perform private.vigiar('2026-12-31 14:11:00+00');
  select * into r from private.vigia where id = 'a';
  if (select count(*) from net._pedidos) <> antes + 2 then raise exception 'depois de 2 h'; end if;
  insert into net._http_response (id, status_code, content, created) values (r.ultimo_req, 200, '{"db":false}', '2026-12-31 14:11:02+00');
  perform private.vigiar('2026-12-31 14:41:00+00');
  select * into r from private.vigia where id = 'a';
  if r.falhas <> 1 or r.ultimo_erro <> '{"db":false}' or r.ok_em <> '2026-12-31 12:11:02+00' or (select count(*) from net._pedidos) <> antes + 3 then raise exception 'banco fora: %', r; end if;
  insert into net._http_response (id, status_code, timed_out, created) values (r.ultimo_req, null, true, '2026-12-31 14:42:00+00');
  perform private.vigiar('2026-12-31 15:11:00+00');
  select * into r from private.vigia where id = 'a';
  if r.falhas <> 2 or r.ultimo_erro <> 'não respondeu' or r.ultimo_status is not null then raise exception 'sem resposta: %', r; end if;
  insert into net._http_response (id, status_code, content, created) values (r.ultimo_req, 200, 'x "db":true', '2026-12-31 15:11:09+00');
  perform private.vigiar('2026-12-31 15:41:00+00');
  select * into r from private.vigia where id = 'a';
  if r.falhas <> 0 or r.ultimo_erro is not null or (select count(*) from net._pedidos) <> antes + 4 then raise exception 'voltou: %', r; end if;
  -- desligado: não consulta
  update private.vigia set ativo = false;
  perform private.vigiar('2027-01-05 15:41:00+00');
  if (select count(*) from net._pedidos) <> antes + 4 then raise exception 'desligado consultou'; end if;
end $$;
-- só o dono do banco usa: visitante e usuário não enxergam
do $$ begin
  if has_schema_privilege('anon', 'private', 'usage') or has_schema_privilege('authenticated', 'private', 'usage') then raise exception 'private aberto'; end if;
end $$;
