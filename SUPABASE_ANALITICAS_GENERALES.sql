-- APPI: métricas agregadas. No se almacenan identificadores, contenido ni eventos crudos.
create table if not exists public.appi_analitica_diaria (
  dia date not null,
  seccion text not null,
  aperturas bigint not null default 0 check (aperturas >= 0),
  primary key (dia, seccion)
);
alter table public.appi_analitica_diaria enable row level security;
revoke all on table public.appi_analitica_diaria from public, anon, authenticated;

create or replace function public.appi_analitica_registrar(p_seccion text)
returns void language plpgsql security definer set search_path = pg_catalog as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if auth.uid() is null or not exists (select 1 from public.appi_perfiles p where p.user_id=auth.uid() and p.rol='usuario' and p.activo=true and p.membresia_vence > now()) then
    raise exception 'No autorizado' using errcode='42501';
  end if;
  if p_seccion is null or p_seccion not in ('inicio','tu_mes','mi_negocio','herramientas','lista_precios','presupuesto_lista','presupuestos','equipo','historico','seguimiento','gestion','campus','stock','notas','simulador','demostracion','encuesta','grabadora') then
    raise exception 'Sección no permitida' using errcode='22023';
  end if;
  insert into public.appi_analitica_diaria(dia,seccion,aperturas) values(hoy,p_seccion,1)
  on conflict (dia,seccion) do update set aperturas=appi_analitica_diaria.aperturas+1;
  delete from public.appi_analitica_diaria where dia < hoy-365;
end $$;
revoke all on function public.appi_analitica_registrar(text) from public, anon;
grant execute on function public.appi_analitica_registrar(text) to authenticated;

create or replace function public.appi_analitica_resumen(p_dias integer default 30)
returns table (dia date, seccion text, aperturas bigint)
language plpgsql stable security definer set search_path = pg_catalog as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if auth.uid() is null or not exists (select 1 from public.appi_perfiles p where p.user_id=auth.uid() and p.rol='admin' and p.activo=true) then
    raise exception 'Solo administración' using errcode='42501';
  end if;
  return query select a.dia,a.seccion,a.aperturas from public.appi_analitica_diaria a
    where a.dia between hoy-(least(greatest(coalesce(p_dias,30),1),90)-1) and hoy order by a.dia,a.seccion;
end $$;
revoke all on function public.appi_analitica_resumen(integer) from public, anon;
grant execute on function public.appi_analitica_resumen(integer) to authenticated;
