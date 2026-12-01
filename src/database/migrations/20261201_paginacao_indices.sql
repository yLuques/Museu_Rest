-- Migração para ordenação das coleções e paginação eficiente.
-- Pode ser executada mais de uma vez: verifica coluna e índices antes de criar.
-- Execute no banco yluques_museu_musica.

-- 1. Adicionar data_cadastro em COLECAO somente se ainda não existir.
SET @tem_coluna_data_cadastro := (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'COLECAO'
      AND COLUMN_NAME = 'data_cadastro'
);

SET @sql_migracao := IF(
    @tem_coluna_data_cadastro = 0,
    'ALTER TABLE COLECAO ADD COLUMN data_cadastro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP',
    'SELECT ''A coluna COLECAO.data_cadastro já existe'' AS migracao'
);
PREPARE stmt_migracao FROM @sql_migracao;
EXECUTE stmt_migracao;
DEALLOCATE PREPARE stmt_migracao;

-- 2. Índice para paginação dos itens por categoria.
SET @tem_indice := (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'ITEM_ACERVO'
      AND INDEX_NAME = 'idx_item_acervo_categoria_data_id'
);
SET @sql_migracao := IF(
    @tem_indice = 0,
    'CREATE INDEX idx_item_acervo_categoria_data_id ON ITEM_ACERVO (id_categoria, data_cadastro, id_item)',
    'SELECT ''Índice idx_item_acervo_categoria_data_id já existe'' AS migracao'
);
PREPARE stmt_migracao FROM @sql_migracao;
EXECUTE stmt_migracao;
DEALLOCATE PREPARE stmt_migracao;

-- 3. Índice para ordenar coleções pela data de cadastro.
SET @tem_indice := (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'COLECAO'
      AND INDEX_NAME = 'idx_colecao_data_id'
);
SET @sql_migracao := IF(
    @tem_indice = 0,
    'CREATE INDEX idx_colecao_data_id ON COLECAO (data_cadastro, id_colecao)',
    'SELECT ''Índice idx_colecao_data_id já existe'' AS migracao'
);
PREPARE stmt_migracao FROM @sql_migracao;
EXECUTE stmt_migracao;
DEALLOCATE PREPARE stmt_migracao;

-- 4. Índice para consultas que partem do item e localizam suas coleções.
SET @tem_indice := (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'COLECAO_ITEM'
      AND INDEX_NAME = 'idx_colecao_item_item_colecao'
);
SET @sql_migracao := IF(
    @tem_indice = 0,
    'CREATE INDEX idx_colecao_item_item_colecao ON COLECAO_ITEM (id_item, id_colecao)',
    'SELECT ''Índice idx_colecao_item_item_colecao já existe'' AS migracao'
);
PREPARE stmt_migracao FROM @sql_migracao;
EXECUTE stmt_migracao;
DEALLOCATE PREPARE stmt_migracao;
