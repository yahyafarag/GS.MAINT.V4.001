UPDATE ui_schemas
SET list_config = '{
  "title": "قائمة الفروع",
  "columns": [
    { "key": "name", "label": "اسم الفرع", "type": "text" },
    { "key": "brand", "label": "العلامة التجارية", "type": "text" },
    { "key": "sector", "label": "القطاع", "type": "text" },
    { "key": "city", "label": "المدينة", "type": "text" },
    { "key": "governorate", "label": "المحافظة", "type": "text" },
    { "key": "phone", "label": "رقم الهاتف", "type": "text" },
    { "key": "created_at", "label": "تاريخ الإضافة", "type": "date" }
  ]
}'::jsonb,
form_config = '{
  "title": "بيانات الفرع",
  "fields": [
    { "key": "name", "label": "اسم الفرع", "type": "text", "required": true },
    { "key": "brand", "label": "العلامة التجارية", "type": "text" },
    { "key": "sector", "label": "القطاع", "type": "text" },
    { "key": "city", "label": "المدينة", "type": "text" },
    { "key": "governorate", "label": "المحافظة", "type": "text" },
    { "key": "address", "label": "العنوان", "type": "textarea" },
    { "key": "phone", "label": "رقم الهاتف", "type": "text" },
    { "key": "latitude", "label": "دائرة العرض (Lat)", "type": "number" },
    { "key": "longitude", "label": "خط الطول (Lng)", "type": "number" }
  ]
}'::jsonb
WHERE table_name = 'branches';

UPDATE ui_schemas
SET list_config = '{
  "title": "قائمة الموظفين",
  "columns": [
    { "key": "full_name", "label": "الاسم الكامل", "type": "text" },
    { "key": "email", "label": "البريد الإلكتروني", "type": "text" },
    { "key": "role", "label": "الدور الوظيفي", "type": "badge", "variant": "status" },
    { "key": "branches.name", "label": "الفرع", "type": "text" },
    { "key": "created_at", "label": "تاريخ الانضمام", "type": "date" }
  ]
}'::jsonb,
form_config = '{
  "title": "بيانات الموظف",
  "fields": [
    { "key": "full_name", "label": "الاسم الكامل", "type": "text", "required": true },
    { "key": "role", "label": "الدور الوظيفي", "type": "select", "options": ["admin", "manager", "technician"], "required": true },
    { "key": "branch_id", "label": "الفرع", "type": "select", "dataSource": "branches", "dataLabel": "name" }
  ]
}'::jsonb
WHERE table_name = 'profiles';
