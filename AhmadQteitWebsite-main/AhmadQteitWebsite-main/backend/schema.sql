-- Neon database for the Ahmad Qteit site, CRM and content panel (already applied to project ahmad-qteit-website).
create table if not exists leads (
  id bigserial primary key,
  name text not null, email text not null, whatsapp text not null, country text not null,
  experience text not null,        -- beginner | under_1y | 1_3y | 3y_plus
  trading_status text not null,    -- not_started | demo | prop | live
  hours_per_week text not null,    -- lt5 | 5_10 | 10p
  goal text not null, story text,
  consent boolean not null default true,
  score int not null default 0, tier text not null default 'C',
  status text not null default 'new',   -- new | contacted | booked | done | won | lost | spam
  notes text, tags text[] not null default '{}', follow_up_at timestamptz,
  lang text, source text,
  submitted_at timestamptz not null default now(), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists leads_status_idx on leads(status);
create index if not exists leads_tier_idx on leads(tier);
create index if not exists leads_country_idx on leads(country);
create index if not exists leads_created_idx on leads(created_at desc);
create table if not exists site_text (key text primary key, en text, ar text, updated_at timestamptz not null default now());
create table if not exists site_settings (key text primary key, value text not null default '', updated_at timestamptz not null default now());
create table if not exists testimonials (
  id bigserial primary key, quote_en text not null default '', quote_ar text not null default '',
  result_en text not null default '', result_ar text not null default '',
  sort int not null default 0, visible boolean not null default true, verified boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
