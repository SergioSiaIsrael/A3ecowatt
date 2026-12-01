-- =====================================================================
--  EcoWatt  |  CONSULTAS PARA OS PRINTS DO 3º CHECKPOINT (item 6 - banco)
--  Rode DEPOIS do arquivo ecowatt_db_script_completo.sql.
--
--  COMO USAR NO MySQL WORKBENCH:
--    * Execute UM BLOCO POR VEZ: selecione só o bloco e aperte Ctrl+Enter
--      (ou clique no raio) e tire o print da tabela de resultado.
--    * Os blocos da PARTE D que dão ERRO são de propósito: o print que
--      interessa é a mensagem vermelha (Action Output) provando que a regra funciona.
--    * Cada bloco traz, em comentário, o resultado esperado.
-- =====================================================================
USE ecowatt_db;
SET SQL_SAFE_UPDATES = 0;

-- =====================================================================
--  PARTE A - ESTRUTURA DO BANCO
-- =====================================================================

-- A1. Tabelas e views criadas (esperado: 6 BASE TABLE + 2 VIEW)
SHOW FULL TABLES;

-- A2. Estrutura de cada tabela (rode um DESCRIBE por vez)
DESCRIBE MORADOR;
DESCRIBE `LOCAL`;
DESCRIBE EQUIPAMENTO;
DESCRIBE MEDICAO;
DESCRIBE META_CONSUMO;
DESCRIBE ALERTA;

-- A3. DDL completo de uma tabela (mostra PK, FK, CHECK, UNIQUE e índices juntos)
SHOW CREATE TABLE ALERTA;
SHOW CREATE TABLE META_CONSUMO;

-- A4. Chaves estrangeiras e regras ON UPDATE / ON DELETE (esperado: 7 linhas)
SELECT rc.TABLE_NAME            AS tabela,
       rc.CONSTRAINT_NAME       AS chave_estrangeira,
       kcu.COLUMN_NAME          AS coluna,
       rc.REFERENCED_TABLE_NAME AS referencia,
       kcu.REFERENCED_COLUMN_NAME AS coluna_ref,
       rc.UPDATE_RULE           AS on_update,
       rc.DELETE_RULE           AS on_delete
FROM information_schema.REFERENTIAL_CONSTRAINTS rc
JOIN information_schema.KEY_COLUMN_USAGE kcu
  ON  kcu.CONSTRAINT_SCHEMA = rc.CONSTRAINT_SCHEMA
  AND kcu.CONSTRAINT_NAME   = rc.CONSTRAINT_NAME
  AND kcu.TABLE_NAME        = rc.TABLE_NAME
WHERE rc.CONSTRAINT_SCHEMA = 'ecowatt_db'
ORDER BY rc.TABLE_NAME, rc.CONSTRAINT_NAME;

-- A5. Regras CHECK (esperado: 7 linhas)
SELECT tc.TABLE_NAME      AS tabela,
       cc.CONSTRAINT_NAME AS restricao,
       cc.CHECK_CLAUSE    AS regra
FROM information_schema.CHECK_CONSTRAINTS cc
JOIN information_schema.TABLE_CONSTRAINTS tc
  ON  tc.CONSTRAINT_SCHEMA = cc.CONSTRAINT_SCHEMA
  AND tc.CONSTRAINT_NAME   = cc.CONSTRAINT_NAME
WHERE cc.CONSTRAINT_SCHEMA = 'ecowatt_db'
  AND tc.CONSTRAINT_TYPE   = 'CHECK'
ORDER BY tc.TABLE_NAME, cc.CONSTRAINT_NAME;

-- A6. Índices e chaves únicas (UNIQUE de email, nome do local e meta por local+período)
SELECT TABLE_NAME AS tabela,
       INDEX_NAME AS indice,
       IF(NON_UNIQUE = 0, 'UNIQUE', 'comum') AS tipo,
       GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS colunas
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'ecowatt_db'
GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
ORDER BY TABLE_NAME, INDEX_NAME;

-- A7. Triggers (esperado: trg_after_insert_medicao e trg_before_update_alerta)
SELECT TRIGGER_NAME       AS gatilho,
       ACTION_TIMING      AS momento,
       EVENT_MANIPULATION AS evento,
       EVENT_OBJECT_TABLE AS tabela
FROM information_schema.TRIGGERS
WHERE TRIGGER_SCHEMA = 'ecowatt_db';

SHOW CREATE TRIGGER trg_after_insert_medicao;

-- A8. Stored procedure
SHOW PROCEDURE STATUS WHERE Db = 'ecowatt_db';
SHOW CREATE PROCEDURE sp_registrar_medicao;

-- A9. Perfis de acesso (DCL)
SHOW GRANTS FOR 'ecowatt_dba'@'localhost';
SHOW GRANTS FOR 'ecowatt_app'@'localhost';
SHOW GRANTS FOR 'ecowatt_reader'@'localhost';

-- =====================================================================
--  PARTE B - DADOS CARREGADOS (DML)
-- =====================================================================

-- B1. Quantidade de registros por tabela
--     (esperado: 3 / 4 / 11 / 150 / 6 / 9)
SELECT 'MORADOR' AS tabela, COUNT(*) AS registros FROM MORADOR
UNION ALL SELECT 'LOCAL',        COUNT(*) FROM `LOCAL`
UNION ALL SELECT 'EQUIPAMENTO',  COUNT(*) FROM EQUIPAMENTO
UNION ALL SELECT 'MEDICAO',      COUNT(*) FROM MEDICAO
UNION ALL SELECT 'META_CONSUMO', COUNT(*) FROM META_CONSUMO
UNION ALL SELECT 'ALERTA',       COUNT(*) FROM ALERTA;

-- B2. Moradores (a senha aparece só como hash, cortado para caber no print)
SELECT id_morador, nome, email, CONCAT(LEFT(senha, 16), '...') AS senha_hash, perfil, data_cadastro
FROM MORADOR;

-- B3. Cômodos
SELECT * FROM `LOCAL`;

-- B4. Equipamentos com o nome do cômodo (JOIN)
SELECT e.id_equipamento, e.nome AS equipamento, e.tipo, l.nome AS comodo, e.potencia AS potencia_w
FROM EQUIPAMENTO e
JOIN `LOCAL` l ON l.id_local = e.id_local
ORDER BY l.id_local, e.id_equipamento;

-- B5. Últimas 10 medições
SELECT m.id_medicao, e.nome AS equipamento, l.nome AS comodo, m.consumo_kwh, m.tensao_v, m.data_hora
FROM MEDICAO m
JOIN EQUIPAMENTO e ON e.id_equipamento = m.id_equipamento
JOIN `LOCAL` l     ON l.id_local = e.id_local
ORDER BY m.data_hora DESC
LIMIT 10;

-- B6. Total do Histórico (esperado: 150 medições e 371,510 kWh)
SELECT COUNT(*) AS medicoes, SUM(consumo_kwh) AS total_kwh FROM MEDICAO;

-- B7. Metas cadastradas
SELECT * FROM META_CONSUMO;

-- B8. Alertas (esperado: 5 Pendente, 1 Em andamento, 3 Resolvido)
SELECT id_alerta, tipo_alerta, status, data_hora, id_morador, data_hora_resolucao,
       LEFT(mensagem, 60) AS mensagem
FROM ALERTA
ORDER BY data_hora;

SELECT status, COUNT(*) AS quantidade FROM ALERTA GROUP BY status;

-- =====================================================================
--  PARTE C - VIEWS E CÁLCULOS (os totais da aplicação, calculados na hora)
-- =====================================================================

-- C1. View de consumo e custo por equipamento
SELECT * FROM vw_consumo_por_equipamento ORDER BY consumo_kwh DESC;

-- C2. Consumo e custo por cômodo, tarifa R$ 0,85/kWh
--     (esperado: Quarto = 166,31 kWh e R$ 141,36)
SELECT comodo,
       ROUND(SUM(consumo_kwh), 2)              AS consumo_kwh,
       ROUND(SUM(consumo_kwh) * 0.85, 2)       AS custo_estimado_rs
FROM vw_consumo_por_equipamento
GROUP BY comodo
ORDER BY consumo_kwh DESC;

-- C3. View de acompanhamento das metas
--     (esperado: Quarto Mensal 111% = Meta ultrapassada em 11%; Sala Mensal 77%)
SELECT * FROM vw_acompanhamento_metas_local ORDER BY id_meta;

-- C4. Números do Painel: últimos 30 dias
--     (esperado: 360,2 kWh e R$ 306,17)
SELECT ROUND(SUM(consumo_kwh), 1)        AS consumo_30_dias_kwh,
       ROUND(SUM(consumo_kwh) * 0.85, 2) AS custo_estimado_rs
FROM MEDICAO
WHERE data_hora > (SELECT MAX(data_hora) FROM MEDICAO) - INTERVAL 30 DAY;

-- C5. Última tensão da rede (esperado: 126,00 V)
SELECT tensao_v, data_hora FROM MEDICAO ORDER BY data_hora DESC LIMIT 1;

-- C6. Dia de pico nos últimos 30 dias (esperado: 22/11)
SELECT DATE(data_hora) AS dia, ROUND(SUM(consumo_kwh), 2) AS consumo_kwh
FROM MEDICAO
WHERE data_hora > (SELECT MAX(data_hora) FROM MEDICAO) - INTERVAL 30 DAY
GROUP BY DATE(data_hora)
ORDER BY consumo_kwh DESC
LIMIT 1;

-- =====================================================================
--  PARTE D - REGRAS EM AÇÃO (triggers, procedure e restrições)
--  Rode cada bloco separado. Os de ERRO são de propósito.
-- =====================================================================

-- D1. Procedure + trigger de alertas automáticos
--     Duas leituras de teste (data 15/11 às 12:00:01 e 12:00:02):
--       1ª = 6,250 kWh no ar-condicionado  -> alerta 'Consumo elevado'
--       2ª = 140,50 V na TV da sala        -> alerta 'Oscilação de tensão'
CALL sp_registrar_medicao(1, 6.250, 126.00, '2026-11-15 12:00:01');
CALL sp_registrar_medicao(9, 1.200, 140.50, '2026-11-15 12:00:02');

SELECT id_alerta, tipo_alerta, status, mensagem
FROM ALERTA
WHERE data_hora IN ('2026-11-15 12:00:01', '2026-11-15 12:00:02');

-- D1 (limpeza): apaga as leituras e os alertas de teste
DELETE FROM ALERTA  WHERE data_hora IN ('2026-11-15 12:00:01', '2026-11-15 12:00:02');
DELETE FROM MEDICAO WHERE data_hora IN ('2026-11-15 12:00:01', '2026-11-15 12:00:02');

-- D2. Trigger que preenche data_hora_resolucao
--     Antes: alerta 'Meta excedida' Pendente, sem data de resolução
SELECT id_alerta, tipo_alerta, status, id_morador, resolucao, data_hora_resolucao
FROM ALERTA WHERE tipo_alerta = 'Meta excedida';

--     Resolve o alerta (não informamos data_hora_resolucao de propósito)
UPDATE ALERTA
SET status = 'Resolvido', id_morador = 1, resolucao = 'Ar-condicionado ajustado para 23 graus.'
WHERE tipo_alerta = 'Meta excedida';

--     Depois: data_hora_resolucao foi preenchida sozinha pelo trigger
SELECT id_alerta, tipo_alerta, status, id_morador, resolucao, data_hora_resolucao
FROM ALERTA WHERE tipo_alerta = 'Meta excedida';

-- D2 (desfazer): volta o alerta para Pendente
UPDATE ALERTA
SET status = 'Pendente', id_morador = NULL, resolucao = NULL, data_hora_resolucao = NULL
WHERE tipo_alerta = 'Meta excedida';

-- D3. Restrições de integridade (CADA UM DEVE DAR ERRO)
-- D3.1 consumo negativo -> Error 3819: Check constraint 'ck_medicao_consumo' is violated
INSERT INTO MEDICAO (id_equipamento, consumo_kwh, tensao_v, data_hora)
VALUES (1, -2.000, 126.00, '2026-11-15 12:00:04');

-- D3.2 perfil inválido -> Error 3819: Check constraint 'ck_morador_perfil' is violated
INSERT INTO MORADOR (nome, email, senha, perfil)
VALUES ('Teste', 'teste@ecowatt.com', 'x', 'Visitante');

-- D3.3 e-mail repetido -> Error 1062: Duplicate entry ... for key 'MORADOR.uq_morador_email'
INSERT INTO MORADOR (nome, email, senha, perfil)
VALUES ('Teste', 'ana.souza@ecowatt.com', 'x', 'Morador');

-- D3.4 meta repetida no mesmo cômodo e período -> Error 1062 (uq_meta_local_periodo)
INSERT INTO META_CONSUMO (id_local, id_morador, consumo_maximo, periodo)
VALUES (1, 1, 100.000, 'Mensal');

-- D3.5 equipamento em cômodo que não existe -> Error 1452: foreign key constraint fails
INSERT INTO EQUIPAMENTO (id_local, nome, tipo, potencia)
VALUES (999, 'Equipamento de teste', 'Teste', 100.00);

-- D3.6 apagar cômodo que tem equipamentos -> Error 1451 (ON DELETE RESTRICT)
DELETE FROM `LOCAL` WHERE id_local = 1;

-- D4. ON DELETE CASCADE: ao apagar um equipamento, as medições dele também somem
--     (este bloco se limpa sozinho; rode as 5 linhas juntas)
INSERT INTO EQUIPAMENTO (id_local, nome, tipo, potencia) VALUES (4, 'Equipamento de teste', 'Teste', 100.00);
SET @eq := LAST_INSERT_ID();
INSERT INTO MEDICAO (id_equipamento, consumo_kwh, tensao_v, data_hora) VALUES (@eq, 1.000, 126.00, '2026-11-15 12:00:03');
SELECT COUNT(*) AS medicoes_do_teste_antes FROM MEDICAO WHERE id_equipamento = @eq;   -- esperado: 1
DELETE FROM EQUIPAMENTO WHERE id_equipamento = @eq;
SELECT COUNT(*) AS medicoes_do_teste_depois FROM MEDICAO WHERE id_equipamento = @eq;  -- esperado: 0

-- D5. (Opcional) Permissões: abra uma NOVA conexão no Workbench com o usuário
--     ecowatt_reader (senha no script completo) e rode:
--       SELECT nome, email, perfil FROM ecowatt_db.MORADOR;   -- funciona
--       SELECT senha FROM ecowatt_db.MORADOR;                 -- Error 1143: acesso negado à coluna
--       DELETE FROM ecowatt_db.ALERTA;                        -- Error 1142: comando negado

-- Conferência final: depois dos testes tudo deve voltar ao normal (150 medições e 9 alertas)
SELECT (SELECT COUNT(*) FROM MEDICAO) AS medicoes, (SELECT COUNT(*) FROM ALERTA) AS alertas;

SET SQL_SAFE_UPDATES = 1;
