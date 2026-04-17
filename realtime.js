// Setup realtime subscription for tasks
export function setupRealtime(supabase, callback) {
  const channel = supabase
    .channel('tasks-changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'app_4040_tasks',
        filter: `user_id=eq.${supabase.auth.getUser().data.user.id}`
      },
      (payload) => {
        if (callback) callback(payload);
      }
    )
    .subscribe();

  // Store channel reference for cleanup
  window.__REALTIME_CHANNEL__ = channel;
}

// Cleanup realtime subscription
export function teardownRealtime() {
  if (window.__REALTIME_CHANNEL__) {
    window.__REALTIME_CHANNEL__.unsubscribe();
    delete window.__REALTIME_CHANNEL__;
  }
}