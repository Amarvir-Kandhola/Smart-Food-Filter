CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL  
);


SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';


SELECT * FROM users;

SELECT 
    c.column_name,
    c.data_type,
    c.is_nullable,
    c.column_default,
    CASE 
        WHEN tc.constraint_type = 'PRIMARY KEY' THEN 'YES'
        ELSE 'NO'
    END AS is_primary_key
FROM 
    information_schema.columns c
LEFT JOIN 
    information_schema.key_column_usage kcu
    ON c.table_name = kcu.table_name
    AND c.column_name = kcu.column_name
LEFT JOIN 
    information_schema.table_constraints tc
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_name = c.table_name
    AND tc.constraint_type = 'PRIMARY KEY'
WHERE 
    c.table_name = 'users'
ORDER BY 
    c.ordinal_position;
