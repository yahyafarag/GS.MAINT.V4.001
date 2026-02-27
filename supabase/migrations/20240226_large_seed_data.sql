-- Large Scale Realistic Data Seeding Script
-- This script generates 100 branches, 100 assets, and 250 tickets.

-- 1. Generate 100 Branches
DO $$
DECLARE
    brands text[] := ARRAY['B. Laban', 'Meat Moot', 'Koshary El Tahrir', 'El Abd', 'TBS', 'Starbucks', 'Costa', 'Cinnabon', 'Dunkin', 'McDonalds'];
    sectors text[] := ARRAY['Retail', 'Production', 'Warehouse', 'Office', 'Distribution'];
    cities text[] := ARRAY['Cairo', 'Giza', 'Alexandria', 'Mansoura', 'Tanta', 'Hurghada', 'Sharm El Sheikh', 'Luxor', 'Aswan', 'Port Said', 'Suez', 'Ismailia', 'Damietta', 'Beni Suef', 'Minya', 'Assiut', 'Sohag', 'Qena', 'Fayoum', 'Zagazig'];
    governorates text[] := ARRAY['Cairo', 'Giza', 'Alexandria', 'Dakahlia', 'Gharbia', 'Red Sea', 'South Sinai', 'Luxor', 'Aswan', 'Port Said', 'Suez', 'Ismailia', 'Damietta', 'Beni Suef', 'Minya', 'Assiut', 'Sohag', 'Qena', 'Fayoum', 'Sharqia'];
    
    i integer;
    brand_idx integer;
    sector_idx integer;
    city_idx integer;
    
    b_name text;
    b_brand text;
    b_sector text;
    b_city text;
    b_gov text;
    b_lat double precision;
    b_lng double precision;
    b_address text;
    b_phone text;
BEGIN
    FOR i IN 1..100 LOOP
        brand_idx := floor(random() * array_length(brands, 1) + 1);
        sector_idx := floor(random() * array_length(sectors, 1) + 1);
        city_idx := floor(random() * array_length(cities, 1) + 1);
        
        b_brand := brands[brand_idx];
        b_sector := sectors[sector_idx];
        b_city := cities[city_idx];
        b_gov := governorates[city_idx]; -- Simplified mapping (index matches city)
        
        b_name := b_brand || ' - ' || b_city || ' ' || i;
        
        -- Approximate coords for Egypt (22-31 N, 25-35 E)
        -- More specific: Cairo ~30N, 31E. Alex ~31N, 29E.
        -- Let's just randomize around 30, 31 with some variance.
        b_lat := 24.0 + random() * 7.0; -- 24 to 31
        b_lng := 29.0 + random() * 5.0; -- 29 to 34
        
        b_address := 'Street ' || floor(random() * 100 + 1) || ', ' || b_city || ', ' || b_gov;
        b_phone := '+201' || floor(random() * 1000000000)::text;
        
        INSERT INTO branches (name, brand, sector, city, governorate, latitude, longitude, address, phone, branch_lat, branch_lng)
        VALUES (b_name, b_brand, b_sector, b_city, b_gov, b_lat, b_lng, b_address, b_phone, b_lat, b_lng);
    END LOOP;
END $$;

-- 2. Generate 100 Assets (Linked to Random Branches)
DO $$
DECLARE
    asset_types text[] := ARRAY['Refrigerator', 'Freezer', 'HVAC Unit', 'Oven', 'Generator', 'Coffee Machine', 'Ice Cream Machine', 'Display Case', 'POS System', 'CCTV System'];
    manufacturers text[] := ARRAY['Samsung', 'Carrier', 'Rational', 'CAT', 'La Marzocco', 'Taylor', 'Toshiba', 'Dell', 'Hikvision', 'Honeywell'];
    status_options text[] := ARRAY['active', 'maintenance', 'retired'];
    
    i integer;
    type_idx integer;
    man_idx integer;
    status_idx integer;
    
    a_name text;
    a_type text;
    a_man text;
    a_status text;
    a_serial text;
    a_branch_id uuid;
BEGIN
    FOR i IN 1..100 LOOP
        type_idx := floor(random() * array_length(asset_types, 1) + 1);
        man_idx := floor(random() * array_length(manufacturers, 1) + 1);
        status_idx := floor(random() * array_length(status_options, 1) + 1);
        
        a_type := asset_types[type_idx];
        a_man := manufacturers[man_idx];
        a_status := status_options[status_idx];
        a_name := a_man || ' ' || a_type || ' ' || i;
        a_serial := 'SN-' || floor(random() * 1000000 + 100000);
        
        -- Pick a random branch
        SELECT id INTO a_branch_id FROM branches ORDER BY random() LIMIT 1;
        
        INSERT INTO maintenance_assets (name, category, manufacturer, status, serial_number, branch_id, location)
        VALUES (a_name, a_type, a_man, a_status, a_serial, a_branch_id, 'Main Floor');
    END LOOP;
END $$;

-- 3. Generate 250 Tickets (Linked to Random Branches and Assets)
DO $$
DECLARE
    titles text[] := ARRAY['AC Not Cooling', 'Freezer Temperature High', 'Oven Not Heating', 'Generator Failure', 'Coffee Machine Leak', 'Ice Cream Machine Jammed', 'Display Case Light Out', 'POS System Offline', 'CCTV Camera Blind', 'Water Leak'];
    descriptions text[] := ARRAY['The unit is making a loud noise and not cooling properly.', 'Temperature is rising above safe limits.', 'Heating element seems broken.', 'Engine failed to start during test.', 'Water leaking from the group head.', 'Auger is stuck and motor is humming.', 'LED strip is flickering.', 'Network connection lost.', 'Image is black.', 'Water pooling on the floor.'];
    status_options text[] := ARRAY['open', 'in_progress', 'resolved', 'closed'];
    priority_options text[] := ARRAY['low', 'medium', 'high', 'critical'];
    
    i integer;
    title_idx integer;
    status_idx integer;
    priority_idx integer;
    
    t_title text;
    t_desc text;
    t_status text;
    t_priority text;
    t_branch_id uuid;
    t_asset_id uuid;
    t_cat_id uuid;
    t_created_at timestamptz;
    t_closed_at timestamptz;
BEGIN
    FOR i IN 1..250 LOOP
        title_idx := floor(random() * array_length(titles, 1) + 1);
        status_idx := floor(random() * array_length(status_options, 1) + 1);
        priority_idx := floor(random() * array_length(priority_options, 1) + 1);
        
        t_title := titles[title_idx];
        t_desc := descriptions[title_idx]; -- Match description to title
        t_status := status_options[status_idx];
        t_priority := priority_options[priority_idx];
        
        -- Random date in last 6 months
        t_created_at := NOW() - (random() * 180 || ' days')::interval;
        
        IF t_status = 'closed' THEN
            t_closed_at := t_created_at + (random() * 5 || ' days')::interval;
        ELSE
            t_closed_at := NULL;
        END IF;
        
        -- Pick random branch
        SELECT id INTO t_branch_id FROM branches ORDER BY random() LIMIT 1;
        
        -- Pick random asset from that branch (if any), else random asset
        SELECT id INTO t_asset_id FROM maintenance_assets WHERE branch_id = t_branch_id ORDER BY random() LIMIT 1;
        IF t_asset_id IS NULL THEN
             SELECT id INTO t_asset_id FROM maintenance_assets ORDER BY random() LIMIT 1;
        END IF;
        
        -- Pick random category
        SELECT id INTO t_cat_id FROM fault_categories ORDER BY random() LIMIT 1;
        
        INSERT INTO tickets (
            title, description, status, priority, 
            branch_id, asset_id, category_id, 
            created_at, closed_at, rating
        )
        VALUES (
            t_title, t_desc, t_status, t_priority, 
            t_branch_id, t_asset_id, t_cat_id, 
            t_created_at, t_closed_at, 
            CASE WHEN t_status = 'closed' THEN floor(random() * 5 + 1) ELSE NULL END
        );
    END LOOP;
END $$;
