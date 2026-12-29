-- Personal read receipts. Only the authenticated FastAPI backend uses this table.
create table if not exists public.notification_reads (
    user_id text not null references public.users(id) on delete cascade,
    notification_id text not null references public.notifications(id) on delete cascade,
    read_at timestamptz not null default now(),
    primary key (user_id, notification_id)
);
alter table public.notification_reads enable row level security;
revoke all on public.notification_reads from public, anon, authenticated;
grant select, insert on public.notification_reads to service_role;
create index if not exists notification_reads_notification_idx
    on public.notification_reads (notification_id);
create index if not exists notifications_station_created_idx
    on public.notifications (station_id, created_at desc);

-- Only new submissions and resubmissions, never historical records or ordinary saves.
create or replace function public.bunkos_notify_submission()
returns trigger language plpgsql security invoker set search_path = '' as $$
declare
    is_shift boolean := tg_table_name = 'shifts';
    shift_label text;
begin
    if new.status is distinct from 'Submitted' then return new; end if;
    if tg_op = 'UPDATE' and old.status = 'Submitted' then return new; end if;
    if is_shift then
        shift_label := new.shift_code;
    else
        select s.shift_code into shift_label from public.shifts s
        where s.id = new.shift_id and s.station_id = new.station_id;
        if not found then return new; end if;
    end if;
    insert into public.notifications
        (id, type, title, message, station_id, recipient_roles, action_url)
    values (
        gen_random_uuid()::text,
        case when is_shift then 'SHIFT_PENDING_VERIFICATION' else 'PAYMENT_SUBMITTED' end,
        case when is_shift then 'Shift ready for review' else 'Payment ready for review' end,
        case when is_shift then 'Check the handover for shift ' else 'Check the collections for shift ' end || shift_label || '.',
        new.station_id, array['STATION_MANAGER'],
        case when is_shift then '/manager/shifts' else '/manager/sales' end
    );
    return new;
end;
$$;
revoke execute on function public.bunkos_notify_submission() from public, anon, authenticated;
grant execute on function public.bunkos_notify_submission() to service_role;
create or replace trigger bunkos_shift_notification
after insert or update of status on public.shifts
for each row execute function public.bunkos_notify_submission();
create or replace trigger bunkos_payment_notification
after insert or update of status on public.payment_reconciliations
for each row execute function public.bunkos_notify_submission();
