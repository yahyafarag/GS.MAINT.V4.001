import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function run() {
  const sql = fs.readFileSync('supabase/migrations/20240226_fix_ui_schemas.sql', 'utf8');
  const { error } = await supabase.rpc('exec_sql', { sql_query: sql });
  if (error) {
    console.error(error);
  } else {
    console.log('Success');
  }
}
run();
