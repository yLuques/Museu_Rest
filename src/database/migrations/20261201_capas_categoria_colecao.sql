-- Adiciona imagens de capa próprias para CATEGORIA e COLECAO.
-- Execute uma única vez no banco yluques_museu_musica.
-- As imagens são armazenadas como URLs públicas, seguindo o padrão atual da MIDIA.

SET @tem_imagem_categoria := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'CATEGORIA'
      AND COLUMN_NAME = 'imagem_url'
);
SET @sql_capas := IF(
    @tem_imagem_categoria = 0,
    'ALTER TABLE CATEGORIA ADD COLUMN imagem_url VARCHAR(500) NULL AFTER descricao',
    'SELECT ''CATEGORIA.imagem_url já existe'' AS migracao'
);
PREPARE stmt_capas FROM @sql_capas;
EXECUTE stmt_capas;
DEALLOCATE PREPARE stmt_capas;

SET @tem_imagem_colecao := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'COLECAO'
      AND COLUMN_NAME = 'imagem_url'
);
SET @sql_capas := IF(
    @tem_imagem_colecao = 0,
    'ALTER TABLE COLECAO ADD COLUMN imagem_url VARCHAR(500) NULL AFTER descricao',
    'SELECT ''COLECAO.imagem_url já existe'' AS migracao'
);
PREPARE stmt_capas FROM @sql_capas;
EXECUTE stmt_capas;
DEALLOCATE PREPARE stmt_capas;
