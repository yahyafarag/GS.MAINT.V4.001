-- Add UI Schema for Inventory
INSERT INTO ui_schemas (table_name, form_config, list_config) VALUES
(
    'inventory',
    '{
        "title": "إدارة المخزون",
        "fields": [
            {"key": "item_name", "label": "اسم الصنف", "type": "text", "required": true},
            {"key": "quantity", "label": "الكمية المتوفرة", "type": "number", "required": true},
            {"key": "min_threshold", "label": "الحد الأدنى للتنبيه", "type": "number", "required": true},
            {"key": "price", "label": "سعر الوحدة", "type": "number", "required": true}
        ]
    }',
    '{
        "title": "قائمة المخزون",
        "columns": [
            {"key": "item_name", "label": "الصنف", "type": "text"},
            {"key": "quantity", "label": "الكمية", "type": "number"},
            {"key": "price", "label": "السعر", "type": "number"},
            {"key": "min_threshold", "label": "حد الطلب", "type": "number"}
        ]
    }'
)
ON CONFLICT (table_name) 
DO UPDATE SET 
    form_config = EXCLUDED.form_config,
    list_config = EXCLUDED.list_config;
