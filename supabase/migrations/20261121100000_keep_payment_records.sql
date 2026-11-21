-- Платіжні записи (ledger) зберігаємо після видалення акаунта чи події: цього вимагає облік.
-- Раніше вони зникали каскадом разом з подією й організатором.
-- Тепер ledger самодостатній: має власне поле організатора (без звʼязку з профілем) і назву події.
-- Зв'язки з подією й учасником стають "set null": запис лишається, коли їх видалено.

alter table public.ledger add column host_id uuid;
alter table public.ledger add column event_title text;

update public.ledger l
  set host_id = e.host_id, event_title = e.title
  from public.events e
  where e.id = l.event_id;

alter table public.ledger alter column event_id drop not null;
alter table public.ledger alter column attendee_id drop not null;

alter table public.ledger drop constraint ledger_event_id_fkey;
alter table public.ledger drop constraint ledger_attendee_id_fkey;
alter table public.ledger
  add constraint ledger_event_id_fkey foreign key (event_id) references public.events (id) on delete set null;
alter table public.ledger
  add constraint ledger_attendee_id_fkey foreign key (attendee_id) references public.event_attendees (id) on delete set null;

create index ledger_host_idx on public.ledger (host_id);

notify pgrst, 'reload schema';
