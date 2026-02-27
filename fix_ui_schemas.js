import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function run() {
  const { data, error } = await supabase.from('ui_schemas').select('*');
  if (error) {
    console.error(error);
    return;
  }
  
  for (const schema of data) {
    let updated = false;
    let newSchema = JSON.parse(JSON.stringify(schema));
    
    if (newSchema.list_config && newSchema.list_config.columns) {
      const newCols = newSchema.list_config.columns.filter(c => c.key !== 'code' && c.key !== 'is_active' && c.key !== 'areas.name' && c.key !== 'sectors.name');
      if (newCols.length !== newSchema.list_config.columns.length) {
        newSchema.list_config.columns = newCols;
        updated = true;
      }
    }
    
    if (newSchema.form_config && newSchema.form_config.fields) {
      const newFields = newSchema.form_config.fields.filter(f => f.key !== 'code' && f.key !== 'is_active' && f.key !== 'area_id' && f.key !== 'sector_id');
      if (newFields.length !== newSchema.form_config.fields.length) {
        newSchema.form_config.fields = newFields;
        updated = true;
      }
    }
    
    if (updated) {
      console.log(`Updating schema for ${schema.table_name}`);
      await supabase.from('ui_schemas').update({
        list_config: newSchema.list_config,
        form_config: newSchema.form_config
      }).eq('id', schema.id);
    }
  }
  console.log('Done');
}
run();
