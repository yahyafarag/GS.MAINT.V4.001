-- 0. Pre-flight: Ensure Unique Constraints exist (Best Effort)
-- We attempt to add constraints for data integrity, but if duplicates exist, we skip adding them.
-- The subsequent INSERTs use PL/pgSQL logic to handle Upserts without relying on these constraints.

DO $$
BEGIN
    -- 1. Branches: Ensure 'name' is unique
    BEGIN
        ALTER TABLE branches ADD CONSTRAINT branches_name_key UNIQUE (name);
    EXCEPTION 
        WHEN duplicate_object THEN NULL; 
        WHEN unique_violation THEN NULL; 
        WHEN OTHERS THEN NULL;
    END;

    -- 2. Fault Categories: Ensure 'name' is unique
    BEGIN
        ALTER TABLE fault_categories ADD CONSTRAINT fault_categories_name_key UNIQUE (name);
    EXCEPTION 
        WHEN duplicate_object THEN NULL;
        WHEN unique_violation THEN NULL;
        WHEN OTHERS THEN NULL;
    END;

    -- 3. Inventory: Ensure 'part_number' is unique
    BEGIN
        ALTER TABLE inventory ADD CONSTRAINT inventory_part_number_key UNIQUE (part_number);
    EXCEPTION 
        WHEN duplicate_object THEN NULL;
        WHEN unique_violation THEN NULL;
        WHEN OTHERS THEN NULL;
    END;
END $$;

-- 1. Insert Real Egyptian Branches (B. Laban Locations)
DO $$
DECLARE
    r RECORD;
    has_branch_lat boolean;
    has_branch_long boolean;
    has_branch_lng boolean;
    col_lat text;
    col_long text;
    query text;
BEGIN
    -- Check for existence of specific columns
    SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'branches' AND column_name = 'branch_lat') INTO has_branch_lat;
    SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'branches' AND column_name = 'branch_long') INTO has_branch_long;
    SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'branches' AND column_name = 'branch_lng') INTO has_branch_lng;

    FOR r IN SELECT * FROM (VALUES 
        ('فرع المهندسين', 30.0558, 31.2089, 'شارع جامعة الدول العربية، المهندسين، الجيزة', '+201000000001'),
        ('فرع مدينة نصر', 30.0636, 31.3436, 'شارع عباس العقاد، مدينة نصر، القاهرة', '+201000000002'),
        ('فرع الإسكندرية - جليم', 31.2389, 29.9658, 'طريق الكورنيش، جليم باي، الإسكندرية', '+201000000003'),
        ('فرع المنصورة', 31.0409, 31.3785, 'المشاية السفلية، أمام نادي جزيرة الورد، المنصورة', '+201000000004'),
        ('فرع طنطا', 30.7865, 31.0004, 'شارع البحر، طنطا، الغربية', '+201000000005')
    ) AS t(name, latitude, longitude, address, phone)
    LOOP
        -- Construct dynamic update/insert to handle schema variations
        IF EXISTS (SELECT 1 FROM branches WHERE name = r.name) THEN
            query := 'UPDATE branches SET latitude = $1, longitude = $2, address = $3, phone = $4';
            IF has_branch_lat THEN
                query := query || ', branch_lat = $1';
            END IF;
            IF has_branch_long THEN
                query := query || ', branch_long = $2';
            ELSIF has_branch_lng THEN
                query := query || ', branch_lng = $2';
            END IF;
            query := query || ' WHERE name = $5';
            
            EXECUTE query USING r.latitude, r.longitude, r.address, r.phone, r.name;
        ELSE
            -- Insert
            query := 'INSERT INTO branches (name, latitude, longitude, address, phone';
            IF has_branch_lat THEN
                query := query || ', branch_lat';
            END IF;
            IF has_branch_long THEN
                query := query || ', branch_long';
            ELSIF has_branch_lng THEN
                query := query || ', branch_lng';
            END IF;
            query := query || ') VALUES ($1, $2, $3, $4, $5';
            
            IF has_branch_lat THEN
                query := query || ', $2'; -- Use latitude value
            END IF;
            IF has_branch_long OR has_branch_lng THEN
                query := query || ', $3'; -- Use longitude value
            END IF;
            query := query || ')';

            EXECUTE query USING r.name, r.latitude, r.longitude, r.address, r.phone;
        END IF;
    END LOOP;
END $$;

-- 2. Insert Realistic Maintenance Categories
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT * FROM (VALUES
        ('التبريد والتكييف (HVAC)', 'high', 'صيانة غرف التبريد، الثلاجات، ومكيفات الهواء المركزية'),
        ('معدات تصنيع الأغذية', 'critical', 'ماكينات الآيس كريم، الخلاطات، أفران التسوية ومعدات المطبخ'),
        ('الكهرباء والتحكم', 'high', 'لوحات الكهرباء، التوصيلات، أنظمة التحكم الآلي (PLC)'),
        ('السباكة والصرف', 'medium', 'شبكات المياه، الصرف الصحي، فلاتر المياه ومعالجة السوائل'),
        ('الأعمال المدنية والإنشائية', 'low', 'الأرضيات، الدهانات، الأبواب، النوافذ والأعمال الهيكلية')
    ) AS t(name, priority_level, description)
    LOOP
        IF EXISTS (SELECT 1 FROM fault_categories WHERE name = r.name) THEN
            UPDATE fault_categories 
            SET priority_level = r.priority_level, description = r.description 
            WHERE name = r.name;
        ELSE
            INSERT INTO fault_categories (name, priority_level, description) 
            VALUES (r.name, r.priority_level, r.description);
        END IF;
    END LOOP;
END $$;

-- 3. Insert Real Enterprise Inventory (Spare Parts)
DO $$
DECLARE
    r RECORD;
BEGIN
    FOR r IN SELECT * FROM (VALUES
        ('كباس دانفوس 1.5 حصان (Danfoss SC15G)', 'CMP-DAN-1.5', 5, 8500.00, 'قطعة', 'Refrigeration', 2),
        ('أسطوانة فريون R404A (10.9 كجم)', 'REF-R404A', 12, 4200.00, 'أسطوانة', 'Refrigeration', 5),
        ('متحكم حرارة ديكسل (Dixell XR60CX)', 'CTRL-XR60CX', 8, 1850.00, 'قطعة', 'Control', 3),
        ('طقم جوانات ماكينة آيس كريم (Taylor O-Ring Kit)', 'KIT-ORING-TYL', 20, 450.00, 'طقم', 'Spare Parts', 10),
        ('موتور مروحة مبخر 16 وات (Elco)', 'MTR-FAN-16W', 15, 650.00, 'قطعة', 'Refrigeration', 5),
        ('كونتاكتور شنايدر 3 فاز 32 أمبير', 'ELC-CONT-32A', 10, 1200.00, 'قطعة', 'Electrical', 4),
        ('حساس حرارة (NTC Probe 1.5m)', 'SENS-NTC-1.5M', 25, 150.00, 'قطعة', 'Sensors', 10),
        ('مضخة مياه غاطسة 1 حصان (Pedrollo)', 'PMP-SUB-1HP', 3, 5500.00, 'قطعة', 'Plumbing', 1),
        ('سكينة قشط ماكينة آيس كريم (Scraper Blade)', 'BLD-SCRP-TYL', 6, 1100.00, 'قطعة', 'Spare Parts', 2),
        ('لوحة إضاءة ليد 60*60 سم (فينوس)', 'LGT-PNL-6060', 30, 350.00, 'قطعة', 'Lighting', 10)
    ) AS t(item_name, part_number, quantity, price, unit, category, min_quantity)
    LOOP
        IF EXISTS (SELECT 1 FROM inventory WHERE part_number = r.part_number) THEN
            UPDATE inventory 
            SET quantity = r.quantity, price = r.price, unit = r.unit, category = r.category, min_quantity = r.min_quantity, item_name = r.item_name
            WHERE part_number = r.part_number;
        ELSE
            INSERT INTO inventory (item_name, part_number, quantity, price, unit, category, min_quantity) 
            VALUES (r.item_name, r.part_number, r.quantity, r.price, r.unit, r.category, r.min_quantity);
        END IF;
    END LOOP;
END $$;
