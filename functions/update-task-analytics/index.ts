import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

serve(async (req) => {
  const { record } = await req.json();

  const weekStart = new Date();
  const day = weekStart.getUTCDay();
  weekStart.setUTCDate(weekStart.getUTCDate() - day);
  weekStart.setUTCHours(0, 0, 0, 0);
  const weekStartDateStr = weekStart.toISOString().split('T')[0];

  const { data: existing, error: fetchError } = await supabase
    .from('app_4040_analytics')
    .select('total_tasks_created,total_tasks_completed')
    .eq('user_id', record.user_id)
    .eq('week_start', weekStartDateStr)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    return new Response(JSON.stringify({ error: fetchError }), { status: 500 });
  }

  const updates = {
    user_id: record.user_id,
    week_start: weekStartDateStr,
    total_tasks_created: existing ? existing.total_tasks_created + 1 : 1,
    total_tasks_completed: existing ? existing.total_tasks_completed + (record.is_completed ? 1 : 0) : (record.is_completed ? 1 : 0),
    unique_days_active: existing ? existing.unique_days_active : 1,
    updated_at: new Date().toISOString(),
  };

  const { error: upsertError } = await supabase
    .from('app_4040_analytics')
    .upsert(updates, { onConflict: 'user_id,week_start' });

  if (upsertError) {
    return new Response(JSON.stringify({ error: upsertError }), { status: 500 });
  }

  return new Response(JSON.stringify({ success: true }), { status: 200 });
});