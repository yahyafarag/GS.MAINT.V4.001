const fs = require('fs');
const path = require('path');

const moves = [
  // Auth
  { from: 'src/pages/LoginPage.tsx', to: 'src/modules/auth/pages/LoginPage.tsx' },
  { from: 'src/contexts/AuthContext.tsx', to: 'src/modules/auth/context/AuthContext.tsx' },
  
  // Dashboard
  { from: 'src/pages/Dashboard.tsx', to: 'src/modules/dashboard/pages/Dashboard.tsx' },
  { from: 'src/pages/ReportsPage.tsx', to: 'src/modules/dashboard/pages/ReportsPage.tsx' },
  
  // Tickets
  { from: 'src/pages/TicketsPage.tsx', to: 'src/modules/tickets/pages/TicketsPage.tsx' },
  { from: 'src/pages/TicketDetailsPage.tsx', to: 'src/modules/tickets/pages/TicketDetailsPage.tsx' },
  { from: 'src/components/TicketMap.tsx', to: 'src/modules/tickets/components/TicketMap.tsx' },
  
  // Assets & Inventory
  { from: 'src/pages/AssetsPage.tsx', to: 'src/modules/assets/pages/AssetsPage.tsx' },
  { from: 'src/pages/InventoryPage.tsx', to: 'src/modules/inventory/pages/InventoryPage.tsx' },
  
  // Organization
  { from: 'src/pages/SectorsPage.tsx', to: 'src/modules/organization/pages/SectorsPage.tsx' },
  { from: 'src/pages/AreasPage.tsx', to: 'src/modules/organization/pages/AreasPage.tsx' },
  { from: 'src/pages/BrandsPage.tsx', to: 'src/modules/organization/pages/BrandsPage.tsx' },
  { from: 'src/pages/BranchesPage.tsx', to: 'src/modules/organization/pages/BranchesPage.tsx' },
  
  // System
  { from: 'src/pages/CategoriesPage.tsx', to: 'src/modules/system/pages/CategoriesPage.tsx' },
  { from: 'src/pages/SchemaEditorPage.tsx', to: 'src/modules/system/pages/SchemaEditorPage.tsx' },
  { from: 'src/pages/UsersPage.tsx', to: 'src/modules/system/pages/UsersPage.tsx' },
  { from: 'src/pages/EvaluationsPage.tsx', to: 'src/modules/system/pages/EvaluationsPage.tsx' },
  
  // Shared
  { from: 'src/components/engine', to: 'src/shared/components/engine' },
  { from: 'src/components/layout', to: 'src/shared/components/layout' },
  { from: 'src/hooks', to: 'src/shared/hooks' },
  { from: 'src/lib', to: 'src/shared/lib' },
  { from: 'src/types', to: 'src/shared/types' }
];

const pathReplacements = [
  { old: '../lib/supabase', new: '@/src/shared/lib/supabase' },
  { old: '../../lib/supabase', new: '@/src/shared/lib/supabase' },
  { old: '../../../lib/supabase', new: '@/src/shared/lib/supabase' },
  { old: './lib/supabase', new: '@/src/shared/lib/supabase' },
  
  { old: '../contexts/AuthContext', new: '@/src/modules/auth/context/AuthContext' },
  { old: '../../contexts/AuthContext', new: '@/src/modules/auth/context/AuthContext' },
  
  { old: '../components/engine/SovereignTable', new: '@/src/shared/components/engine/SovereignTable' },
  { old: '../../components/engine/SovereignTable', new: '@/src/shared/components/engine/SovereignTable' },
  { old: '../components/engine/SovereignActionModal', new: '@/src/shared/components/engine/SovereignActionModal' },
  { old: '../../components/engine/SovereignActionModal', new: '@/src/shared/components/engine/SovereignActionModal' },
  
  { old: '../components/layout/ProtectedLayout', new: '@/src/shared/components/layout/ProtectedLayout' },
  { old: '../components/layout/RoleProtectedRoute', new: '@/src/shared/components/layout/RoleProtectedRoute' },
  
  { old: '../hooks/useSovereign', new: '@/src/shared/hooks/useSovereign' },
  { old: '../../hooks/useSovereign', new: '@/src/shared/hooks/useSovereign' },
  
  { old: '../hooks/useGeoLocation', new: '@/src/shared/hooks/useGeoLocation' },
  { old: '../../hooks/useGeoLocation', new: '@/src/shared/hooks/useGeoLocation' },
  
  { old: '../types', new: '@/src/shared/types' },
  { old: '../../types', new: '@/src/shared/types' },
  
  { old: '../components/TicketMap', new: '@/src/modules/tickets/components/TicketMap' },
  { old: '../../components/TicketMap', new: '@/src/modules/tickets/components/TicketMap' },
  
  // App.tsx specific
  { old: './contexts/AuthContext', new: '@/src/modules/auth/context/AuthContext' },
  { old: './components/layout/ProtectedLayout', new: '@/src/shared/components/layout/ProtectedLayout' },
  { old: './components/layout/RoleProtectedRoute', new: '@/src/shared/components/layout/RoleProtectedRoute' },
  { old: './pages/LoginPage', new: '@/src/modules/auth/pages/LoginPage' },
  { old: './pages/Dashboard', new: '@/src/modules/dashboard/pages/Dashboard' },
  { old: './pages/SectorsPage', new: '@/src/modules/organization/pages/SectorsPage' },
  { old: './pages/AreasPage', new: '@/src/modules/organization/pages/AreasPage' },
  { old: './pages/BrandsPage', new: '@/src/modules/organization/pages/BrandsPage' },
  { old: './pages/BranchesPage', new: '@/src/modules/organization/pages/BranchesPage' },
  { old: './pages/AssetsPage', new: '@/src/modules/assets/pages/AssetsPage' },
  { old: './pages/CategoriesPage', new: '@/src/modules/system/pages/CategoriesPage' },
  { old: './pages/TicketsPage', new: '@/src/modules/tickets/pages/TicketsPage' },
  { old: './pages/TicketDetailsPage', new: '@/src/modules/tickets/pages/TicketDetailsPage' },
  { old: './pages/InventoryPage', new: '@/src/modules/inventory/pages/InventoryPage' },
  { old: './pages/UsersPage', new: '@/src/modules/system/pages/UsersPage' },
  { old: './pages/EvaluationsPage', new: '@/src/modules/system/pages/EvaluationsPage' },
  { old: './pages/ReportsPage', new: '@/src/modules/dashboard/pages/ReportsPage' },
  { old: './pages/SchemaEditorPage', new: '@/src/modules/system/pages/SchemaEditorPage' },
];

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 1. Move files/directories
moves.forEach(move => {
  const fromPath = path.join(__dirname, move.from);
  const toPath = path.join(__dirname, move.to);
  
  if (fs.existsSync(fromPath)) {
    ensureDir(path.dirname(toPath));
    fs.renameSync(fromPath, toPath);
    console.log(`Moved: ${move.from} -> ${move.to}`);
  } else {
    console.log(`Not found: ${move.from}`);
  }
});

// 2. Update imports in all .ts and .tsx files
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        results.push(file);
      }
    }
  });
  return results;
}

const allFiles = walk(path.join(__dirname, 'src'));

allFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let modified = false;
  
  pathReplacements.forEach(rep => {
    // Replace exact import paths (with quotes)
    const regex1 = new RegExp(`from ['"]${rep.old}['"]`, 'g');
    if (regex1.test(content)) {
      content = content.replace(regex1, `from '${rep.new}'`);
      modified = true;
    }
    
    // Replace dynamic imports or other string usages
    const regex2 = new RegExp(`import\\(['"]${rep.old}['"]\\)`, 'g');
    if (regex2.test(content)) {
      content = content.replace(regex2, `import('${rep.new}')`);
      modified = true;
    }
  });
  
  if (modified) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated imports in: ${file}`);
  }
});

// Clean up empty directories
const dirsToClean = [
  'src/pages',
  'src/components',
  'src/contexts',
  'src/hooks',
  'src/lib',
  'src/types'
];

dirsToClean.forEach(dir => {
  const fullPath = path.join(__dirname, dir);
  if (fs.existsSync(fullPath)) {
    try {
      fs.rmdirSync(fullPath);
      console.log(`Removed empty directory: ${dir}`);
    } catch (e) {
      console.log(`Could not remove directory (might not be empty): ${dir}`);
    }
  }
});

console.log('Refactoring complete!');
