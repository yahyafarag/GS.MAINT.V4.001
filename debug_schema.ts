import { supabase } from './src/shared/lib/supabase';

async function debugSchema() {
  console.log('--- Debugging Inventory Table ---');
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .limit(1);
  
  if (error) {
    console.error('Error fetching inventory:', error.message);
  } else {
    console.log('Inventory sample row keys:', Object.keys(data[0] || {}));
  }

  console.log('\n--- Debugging Fault Categories Table ---');
  const { data: catData, error: catError } = await supabase
    .from('fault_categories')
    .select('*')
    .limit(1);
  
  if (catError) {
    console.error('Error fetching categories:', catError.message);
  } else {
    console.log('Categories sample row keys:', Object.keys(catData[0] || {}));
  }
}

debugSchema();
