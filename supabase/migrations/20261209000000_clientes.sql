-- Clientes de LymunArt: solicitudes, propuestas, trabajos y etapas.
-- El cliente pide, LymunArt propone y el cliente decide. Cada cliente solo ve lo suyo;
-- el fundador (es_admin) ve y gestiona todo.

-- Perfil del cliente. Se crea al registrarse, con la aceptación del tratamiento de datos (Ley 1581 de 2012).
create table perfiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  telefono text,
  empresa text,
  -- Solo se cambia desde el panel de Supabase, nunca desde la página
  es_admin boolean not null default false,
  acepta_datos_en timestamptz not null default now(),
  version_politica text not null,
  creado_en timestamptz not null default now()
);

-- ¿Quien pregunta es el fundador? Las reglas de abajo la usan para darle acceso a todo.
create function es_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select p.es_admin from public.perfiles p where p.id = (select auth.uid())), false);
$$;

-- Lo que el cliente pide. LymunArt responde con una propuesta en la misma fila.
create table solicitudes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null default auth.uid() references perfiles on delete cascade,
  servicio text not null check (servicio in ('mantenimiento', 'paginas-web', 'apps', 'automatizacion')),
  descripcion text not null check (length(trim(descripcion)) > 0),
  estado text not null default 'nueva'
    check (estado in ('nueva', 'propuesta', 'aceptada', 'rechazada', 'cancelada')),
  propuesta_detalle text,
  propuesta_valor numeric(14, 2) check (propuesta_valor >= 0),
  propuesta_dias int check (propuesta_dias > 0),
  propuesta_enviada_en timestamptz,
  decidida_en timestamptz,
  creado_en timestamptz not null default now(),
  -- No hay propuesta sin valor y tiempo
  check (estado in ('nueva', 'cancelada') or (propuesta_valor is not null and propuesta_dias is not null))
);

-- Un trabajo nace cuando el cliente acepta una propuesta
create table trabajos (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null unique references solicitudes on delete cascade,
  cliente_id uuid not null references perfiles on delete cascade,
  titulo text not null,
  servicio text not null,
  valor numeric(14, 2) not null check (valor >= 0),
  -- El pago se hace por fuera de la página; aquí solo se marca
  pagado boolean not null default false,
  estado text not null default 'en_curso' check (estado in ('en_curso', 'completado', 'cancelado')),
  creado_en timestamptz not null default now(),
  completado_en timestamptz
);

-- El trabajo avanza por etapas y el cliente aprueba cada una antes de seguir
create table etapas (
  id uuid primary key default gen_random_uuid(),
  trabajo_id uuid not null references trabajos on delete cascade,
  orden int not null,
  titulo text not null,
  descripcion text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'en_revision', 'aprobada', 'con_cambios')),
  comentario_cliente text,
  decidida_en timestamptz,
  unique (trabajo_id, orden)
);

create index solicitudes_por_cliente on solicitudes (cliente_id);
create index trabajos_por_cliente on trabajos (cliente_id);
create index etapas_por_trabajo on etapas (trabajo_id);

-- Reglas por fila ------------------------------------------------------------

alter table perfiles enable row level security;
alter table solicitudes enable row level security;
alter table trabajos enable row level security;
alter table etapas enable row level security;

revoke all on perfiles, solicitudes, trabajos, etapas from anon;
revoke all on perfiles, solicitudes, trabajos, etapas from authenticated;

-- Perfil: cada uno crea y lee el suyo, y solo puede cambiar sus datos de contacto
grant select, insert on perfiles to authenticated;
grant update (nombre, telefono, empresa) on perfiles to authenticated;
create policy "ver mi perfil" on perfiles for select to authenticated
  using (id = (select auth.uid()) or (select es_admin()));
create policy "crear mi perfil" on perfiles for insert to authenticated
  with check (id = (select auth.uid()) and es_admin = false);
create policy "cambiar mi perfil" on perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Solicitudes: el cliente crea y lee las suyas; decide la propuesta con decidir_propuesta()
grant select, insert on solicitudes to authenticated;
grant update, delete on solicitudes to authenticated;
create policy "ver mis solicitudes" on solicitudes for select to authenticated
  using (cliente_id = (select auth.uid()) or (select es_admin()));
create policy "pedir" on solicitudes for insert to authenticated
  with check (cliente_id = (select auth.uid()) and estado = 'nueva' and propuesta_valor is null);
create policy "admin gestiona solicitudes" on solicitudes for update to authenticated
  using ((select es_admin())) with check ((select es_admin()));
create policy "admin borra solicitudes" on solicitudes for delete to authenticated
  using ((select es_admin()));

-- Trabajos y etapas: el cliente solo los lee; el fundador los gestiona
grant select, insert, update, delete on trabajos, etapas to authenticated;
create policy "ver mis trabajos" on trabajos for select to authenticated
  using (cliente_id = (select auth.uid()) or (select es_admin()));
create policy "admin gestiona trabajos" on trabajos for all to authenticated
  using ((select es_admin())) with check ((select es_admin()));
create policy "ver mis etapas" on etapas for select to authenticated
  using ((select es_admin()) or exists (
    select 1 from trabajos t where t.id = trabajo_id and t.cliente_id = (select auth.uid())
  ));
create policy "admin gestiona etapas" on etapas for all to authenticated
  using ((select es_admin())) with check ((select es_admin()));

-- Decisiones del cliente -----------------------------------------------------
-- El cliente no edita filas directamente: decide con estas funciones, que solo cambian lo permitido.

-- Aceptar o rechazar una propuesta. Al aceptar nace el trabajo con el valor propuesto.
create function decidir_propuesta(p_solicitud uuid, p_acepta boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare s public.solicitudes;
begin
  select * into s from public.solicitudes
    where id = p_solicitud and cliente_id = (select auth.uid()) and estado = 'propuesta'
    for update;
  if not found then
    raise exception 'Esa propuesta no existe o ya fue decidida';
  end if;

  update public.solicitudes
    set estado = case when p_acepta then 'aceptada' else 'rechazada' end, decidida_en = now()
    where id = s.id;

  if p_acepta then
    insert into public.trabajos (solicitud_id, cliente_id, titulo, servicio, valor)
      values (s.id, s.cliente_id, left(s.descripcion, 80), s.servicio, s.propuesta_valor);
  end if;
end;
$$;

-- Aprobar una etapa o pedir cambios, con un comentario opcional
create function decidir_etapa(p_etapa uuid, p_aprueba boolean, p_comentario text default null) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.etapas e
    set estado = case when p_aprueba then 'aprobada' else 'con_cambios' end,
        comentario_cliente = nullif(trim(p_comentario), ''),
        decidida_en = now()
    from public.trabajos t
    where e.id = p_etapa and t.id = e.trabajo_id
      and t.cliente_id = (select auth.uid()) and e.estado = 'en_revision';
  if not found then
    raise exception 'Esa etapa no está esperando tu revisión';
  end if;
end;
$$;

-- Cuántos trabajos completados tiene quien pregunta. Con 3 se activa LymunArt Dev (lib/acceso-dev.ts).
create function servicios_completados() returns int
language sql stable security definer set search_path = ''
as $$
  select count(*)::int from public.trabajos
    where cliente_id = (select auth.uid()) and estado = 'completado';
$$;

revoke execute on function es_admin(), decidir_propuesta(uuid, boolean), decidir_etapa(uuid, boolean, text), servicios_completados() from public, anon;
grant execute on function es_admin(), decidir_propuesta(uuid, boolean), decidir_etapa(uuid, boolean, text), servicios_completados() to authenticated;

-- La app de finanzas es privada: las cuentas de clientes no pueden usarla ----------

-- ¿Quien pregunta es un cliente? (tiene perfil y no es el fundador)
create function es_cliente() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and not p.es_admin);
$$;
revoke execute on function es_cliente() from public, anon;
grant execute on function es_cliente() to authenticated;

-- Regla restrictiva: se suma a "solo lo propio" de cada tabla de finanzas, así un cliente no lee ni escribe nada
do $$
declare tabla text;
begin
  foreach tabla in array array['cuentas', 'movimientos', 'deudas', 'pagos_deuda', 'proyectos', 'presupuesto',
                               'por_cobrar', 'conexiones', 'compras_tax_free', 'llaves_wallet'] loop
    if to_regclass('public.' || tabla) is not null then
      execute format(
        'create policy "sin clientes" on %I as restrictive for all to authenticated using (not (select public.es_cliente())) with check (not (select public.es_cliente()))',
        tabla
      );
    end if;
  end loop;
end $$;
