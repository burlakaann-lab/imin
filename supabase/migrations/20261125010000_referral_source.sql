-- Звідки людина дізналась про Imin (питання в першому кроці анкети).
alter table public.profiles
  add column if not exists referral_source text
    check (referral_source in ('instagram','tiktok','facebook','telegram','google','friend','event','other')),
  add column if not exists referral_other text check (char_length(referral_other) <= 100);

notify pgrst, 'reload schema';
