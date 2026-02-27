import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

async function checkConstraints() {
  const { data, error } = await supabase
    .rpc('get_table_constraints', { p_table_name: 'tickets' });
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Constraints on tickets:', JSON.stringify(data, null, 2));
  }
}

checkConstraints();
