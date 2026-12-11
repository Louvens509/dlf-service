CREATE TABLE test_etape2 (id INT AUTO_INCREMENT PRIMARY KEY, produit VARCHAR(50), prix DECIMAL(10,2));
INSERT INTO test_etape2 (produit, prix) VALUES ('Riz 25 lb', 1500), ('Huile 1 gallon', 950);
SELECT * FROM test_etape2;
