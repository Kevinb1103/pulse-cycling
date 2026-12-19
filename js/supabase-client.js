// js/supabase-client.js
const SUPABASE_URL = 'https://kquwgxebtquegsmegrjn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CAtaY-8nuie1R4O0-AcV2g_ilQMLmft';

// Creamos el cliente global de Supabase
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);