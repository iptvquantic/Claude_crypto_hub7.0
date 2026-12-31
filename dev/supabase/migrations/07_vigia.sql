-- NEXUS HUB — vigia dos sistemas (31/12/2026). Idempotente; não toca em dados de clientes.
--
-- O Supabase grátis pausa um projeto que fica ~7 dias sem atividade no banco (aconteceu com o do LicitaFácil em
-- 12/11/2026) e o GitHub desliga os agendamentos de um repositório público depois de 60 dias sem commit. Para
-- nenhum sistema depender só do GitHub, este banco (que nunca fica parado) também consulta os outros a cada
-- poucas horas, por endereços públicos de saúde que leem o banco de verdade. Nenhuma senha nem chave aqui.
-- Falhou → tenta de novo em 30 min, até voltar. Situação: select * from private.vigia;
--
-- Desligar: select cron.unschedule('nexus-vigia');
-- Tirar ou pôr um sistema: update private.vigia set ativo = false where id = '…';

create table if not exists private.vigia (
  id text primary key,
  url text not null,
  espera text not null,                     -- trecho que a resposta certa precisa ter
  horas smallint not null default 3 check (horas between 1 and 24),
  ativo boolean not null default true,
  ultimo_em timestamptz,                    -- última consulta enviada
  ultimo_req bigint,                        -- pedido do pg_net ainda sem resposta lida
  ultimo_status int,
  ultimo_erro text,
  ok_em timestamptz,                        -- última resposta certa
  falhas int not null default 0             -- seguidas
);
alter table private.vigia enable row level security;

create or replace function private.vigiar(p_agora timestamptz default now()) returns void
language plpgsql security definer set search_path = '' as $$
declare r record; resp record; certo boolean; n int;
begin
  for r in select * from private.vigia where ativo order by id for update loop
    n := r.falhas;
    -- resposta da consulta anterior (o pg_net responde em segundo plano)
    if r.ultimo_req is not null then
      select status_code, content, error_msg, timed_out, created into resp from net._http_response where id = r.ultimo_req;
      if found then
        certo := resp.status_code = 200 and position(r.espera in coalesce(resp.content, '')) > 0;
        certo := coalesce(certo, false);
        n := case when certo then 0 else n + 1 end;
        update private.vigia set ultimo_status = resp.status_code, falhas = n, ultimo_req = null,
          ok_em = case when certo then resp.created else ok_em end,
          ultimo_erro = case when certo then null else
            left(coalesce(resp.error_msg, case when resp.timed_out then 'não respondeu' end, nullif(resp.content, ''), 'sem resposta'), 200) end
        where id = r.id;
      end if;
    end if;
    if r.ultimo_em is null or n > 0 or p_agora >= r.ultimo_em + make_interval(hours => r.horas) - interval '1 minute' then
      update private.vigia set ultimo_em = p_agora, ultimo_req = net.http_get(url := r.url,
        headers := '{"user-agent": "nexus-hub-vigia/1"}'::jsonb, timeout_milliseconds := 60000) where id = r.id;
    end if;
  end loop;
end $$;

insert into private.vigia (id, url, espera, horas) values
  ('licitafacil', 'https://licitafacil-one.vercel.app/api/health?manter=1', '"db":"ok"', 2),
  ('meu-caixa', 'https://jgqhtshcuyzytljkmmxd.supabase.co/functions/v1/whatsapp?health=1', '"db":true', 2),
  ('nexus-calendar', 'https://ccgpmnqlqsuetqindwkb.supabase.co/functions/v1/nexus-calendar/publico', '"ok":true', 6),
  ('nexusgov', 'https://nexusgov.vercel.app/api/health', '"banco":"ok"', 6)
on conflict (id) do nothing;
-- (o CREDIX já é consultado a cada 10 min pela rotina da migração 06)

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(j.jobid) from cron.job j where j.jobname = 'nexus-vigia';
    perform cron.schedule('nexus-vigia', '11,41 * * * *', 'select private.vigiar()');
  end if;
end $$;
