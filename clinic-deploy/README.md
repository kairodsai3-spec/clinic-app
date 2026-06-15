# คลินิกความงาม — ระบบจัดการลูกค้า

## วิธี Deploy

### 1. สร้าง Supabase Database
ไปที่ https://supabase.com → New Project → SQL Editor แล้วรัน:

```sql
create table customers (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  last text default '',
  phone text default '',
  cardid text default '',
  courses text[] default '{}',
  total numeric default 0,
  paid numeric default 0,
  note text default '',
  appt text default '',
  lastvisit text default '',
  created_at timestamptz default now()
);
alter table customers enable row level security;
create policy "allow all" on customers for all using (true) with check (true);
```

จากนั้นไปที่ Settings → API → copy `Project URL` และ `anon public key`

### 2. Deploy บน Vercel
1. อัปโหลด folder นี้ขึ้น GitHub
2. ไปที่ https://vercel.com → Import repository
3. ใส่ Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL จาก Supabase
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon key จาก Supabase
4. กด Deploy
