// Public settings for the fan-agreement counts. The anon key is safe to publish:
// it can only call the two functions in docs/supabase.sql, not read or write the table.
// Leave both empty to turn the feature off.
window.VAR_CONFIG = {
  supabaseUrl: '',
  supabaseAnonKey: '',
};
