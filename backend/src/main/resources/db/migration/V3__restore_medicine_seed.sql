
-- V3: Restore missing demo medicine records

INSERT INTO medicines
    (name, active_ingredient, manufacturer, dosage_form, strength)
SELECT
    v.name,
    v.active_ingredient,
    v.manufacturer,
    v.dosage_form,
    v.strength
FROM (VALUES
    ('Medifind Para 500', 'Paracetamol', 'Demo Pharma', 'Tablet', '500 mg'),
    ('Medifind Para 250', 'Paracetamol', 'Demo Pharma', 'Tablet', '250 mg'),
    ('Medifind Ibu 200', 'Ibuprofen', 'Demo Pharma', 'Tablet', '200 mg'),
    ('Medifind Ibu 400', 'Ibuprofen', 'Demo Pharma', 'Tablet', '400 mg'),
    ('Medifind Amox 500', 'Amoxicillin', 'Demo Pharma', 'Capsule', '500 mg'),
    ('Medifind Amox 250', 'Amoxicillin', 'Demo Pharma', 'Capsule', '250 mg'),
    ('Medifind Cet 10', 'Cetirizine', 'Demo Pharma', 'Tablet', '10 mg'),
    ('Medifind Lor 10', 'Loratadine', 'Demo Pharma', 'Tablet', '10 mg'),
    ('Medifind Ome 20', 'Omeprazole', 'Demo Pharma', 'Capsule', '20 mg'),
    ('Medifind Pan 40', 'Pantoprazole', 'Demo Pharma', 'Tablet', '40 mg'),
    ('Medifind Met 500', 'Metformin', 'Demo Pharma', 'Tablet', '500 mg'),
    ('Medifind Met 850', 'Metformin', 'Demo Pharma', 'Tablet', '850 mg'),
    ('Medifind Ato 10', 'Atorvastatin', 'Demo Pharma', 'Tablet', '10 mg'),
    ('Medifind Ato 20', 'Atorvastatin', 'Demo Pharma', 'Tablet', '20 mg'),
    ('Medifind Los 50', 'Losartan', 'Demo Pharma', 'Tablet', '50 mg'),
    ('Medifind Los 100', 'Losartan', 'Demo Pharma', 'Tablet', '100 mg'),
    ('Medifind Aml 5', 'Amlodipine', 'Demo Pharma', 'Tablet', '5 mg'),
    ('Medifind Aml 10', 'Amlodipine', 'Demo Pharma', 'Tablet', '10 mg'),
    ('Medifind Lev 25', 'Levothyroxine', 'Demo Pharma', 'Tablet', '25 mcg'),
    ('Medifind Lev 50', 'Levothyroxine', 'Demo Pharma', 'Tablet', '50 mcg'),
    ('Medifind Sal Inhaler', 'Salbutamol', 'Demo Pharma', 'Inhaler', '100 mcg'),
    ('Medifind Bud Inhaler', 'Budesonide', 'Demo Pharma', 'Inhaler', '200 mcg'),
    ('Medifind Flu 20', 'Fluoxetine', 'Demo Pharma', 'Capsule', '20 mg'),
    ('Medifind Ser 50', 'Sertraline', 'Demo Pharma', 'Tablet', '50 mg'),
    ('Medifind Dic 50', 'Diclofenac', 'Demo Pharma', 'Tablet', '50 mg'),
    ('Medifind Nap 250', 'Naproxen', 'Demo Pharma', 'Tablet', '250 mg'),
    ('Medifind Azi 250', 'Azithromycin', 'Demo Pharma', 'Tablet', '250 mg'),
    ('Medifind Cla 500', 'Clarithromycin', 'Demo Pharma', 'Tablet', '500 mg'),
    ('Medifind Mon 10', 'Montelukast', 'Demo Pharma', 'Tablet', '10 mg'),
    ('Medifind Fam 20', 'Famotidine', 'Demo Pharma', 'Tablet', '20 mg')
) AS v(name, active_ingredient, manufacturer, dosage_form, strength)
WHERE NOT EXISTS (
    SELECT 1
    FROM medicines m
    WHERE m.name = v.name
);
