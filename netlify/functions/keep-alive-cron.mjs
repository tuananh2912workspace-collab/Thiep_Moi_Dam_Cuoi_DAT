import pingSupabase from './keep-alive.mjs';

export const config = {
  schedule: '0 2 */3 * *',
};

export default async () => {
  const res = await pingSupabase();
  if (!res.ok) {
    console.error('Supabase keep-alive cron failed with HTTP', res.status);
  }
  return res;
};
