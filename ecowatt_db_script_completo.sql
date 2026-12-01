-- =====================================================================
--  EcoWatt  |  Banco de dados: ecowatt_db  |  MySQL 8.0
--  3º CHECKPOINT DA A3  -  SCRIPT COMPLETO
--  Conteúdo: DDL (tabelas, chaves, CHECK, UNIQUE, índices), VIEWs,
--            TRIGGERs, PROCEDURE, DML (carga de dados) e DCL (perfis)
--
--  COMO EXECUTAR (MySQL Workbench):
--    1) Conecte como root (ou outro usuário com todos os privilégios).
--    2) Abra este arquivo e clique no raio (Execute the selected portion
--       of the script) SEM selecionar nada, para rodar tudo de uma vez.
--    3) Depois, use o arquivo ecowatt_consultas_para_prints.sql para
--       mostrar as tabelas, views, triggers etc. e tirar os prints.
--
--  ATENÇÃO: o script espera que o banco ecowatt_db ainda NÃO exista.
--  Se já existir, faça backup e descomente a linha DROP abaixo
--  (ela APAGA o banco inteiro e tudo que está dentro).
-- =====================================================================
SET NAMES utf8mb4;
SET SQL_SAFE_UPDATES = 0;

-- DROP DATABASE IF EXISTS ecowatt_db;
CREATE DATABASE IF NOT EXISTS ecowatt_db DEFAULT CHARACTER SET utf8mb4;
USE ecowatt_db;

-- =====================================================================
--  1. DDL - TABELAS (ordem: primeiro as que não têm chave estrangeira)
-- =====================================================================

-- 1.1 MORADOR
CREATE TABLE MORADOR (
  id_morador     INT           NOT NULL AUTO_INCREMENT,
  nome           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL,
  senha          VARCHAR(255)  NOT NULL,
  perfil         VARCHAR(50)   NOT NULL,
  data_cadastro  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_morador PRIMARY KEY (id_morador),
  CONSTRAINT uq_morador_email UNIQUE (email),
  CONSTRAINT ck_morador_perfil CHECK (perfil IN ('Responsável', 'Morador'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1.2 LOCAL (cômodo / ambiente monitorado)
--     LOCAL é palavra do MySQL, por isso o nome vai entre crases.
CREATE TABLE `LOCAL` (
  id_local       INT           NOT NULL AUTO_INCREMENT,
  nome           VARCHAR(100)  NOT NULL,
  descricao      TEXT          NULL,
  data_cadastro  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_local PRIMARY KEY (id_local),
  CONSTRAINT uq_local_nome UNIQUE (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1.3 EQUIPAMENTO
CREATE TABLE EQUIPAMENTO (
  id_equipamento INT            NOT NULL AUTO_INCREMENT,
  id_local       INT            NOT NULL,
  nome           VARCHAR(100)   NOT NULL,
  tipo           VARCHAR(50)    NOT NULL,
  potencia       DECIMAL(10,2)  NOT NULL,
  data_cadastro  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_equipamento PRIMARY KEY (id_equipamento),
  INDEX idx_equipamento_local (id_local),
  CONSTRAINT fk_equipamento_local FOREIGN KEY (id_local)
    REFERENCES `LOCAL` (id_local)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_equipamento_potencia CHECK (potencia > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1.4 MEDICAO (uma linha por leitura enviada pelo dispositivo medidor)
CREATE TABLE MEDICAO (
  id_medicao     INT            NOT NULL AUTO_INCREMENT,
  id_equipamento INT            NOT NULL,
  consumo_kwh    DECIMAL(10,3)  NOT NULL,
  tensao_v       DECIMAL(6,2)   NULL,
  data_hora      DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_medicao PRIMARY KEY (id_medicao),
  INDEX idx_medicao_equipamento_data (id_equipamento, data_hora),
  CONSTRAINT fk_medicao_equipamento FOREIGN KEY (id_equipamento)
    REFERENCES EQUIPAMENTO (id_equipamento)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT ck_medicao_consumo CHECK (consumo_kwh >= 0),
  CONSTRAINT ck_medicao_tensao  CHECK (tensao_v IS NULL OR (tensao_v >= 0 AND tensao_v <= 260))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1.5 META_CONSUMO
--     A chave única uq_meta_local_periodo (id_local, periodo) já funciona como
--     índice para as buscas por cômodo e período (não precisa de outro índice igual).
CREATE TABLE META_CONSUMO (
  id_meta         INT            NOT NULL AUTO_INCREMENT,
  id_local        INT            NOT NULL,
  id_morador      INT            NOT NULL,
  consumo_maximo  DECIMAL(10,3)  NOT NULL,
  periodo         VARCHAR(50)    NOT NULL,
  data_cadastro   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_meta PRIMARY KEY (id_meta),
  CONSTRAINT uq_meta_local_periodo UNIQUE (id_local, periodo),
  CONSTRAINT fk_meta_local FOREIGN KEY (id_local)
    REFERENCES `LOCAL` (id_local)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_meta_morador FOREIGN KEY (id_morador)
    REFERENCES MORADOR (id_morador)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_meta_consumo_maximo CHECK (consumo_maximo > 0),
  CONSTRAINT ck_meta_periodo CHECK (periodo IN ('Mensal', 'Semanal', 'Diário'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 1.6 ALERTA
CREATE TABLE ALERTA (
  id_alerta            INT          NOT NULL AUTO_INCREMENT,
  id_equipamento       INT          NULL,
  id_morador           INT          NULL,
  id_medicao           INT          NULL,
  tipo_alerta          VARCHAR(50)  NOT NULL,
  mensagem             TEXT         NOT NULL,
  data_hora            DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status               VARCHAR(30)  NOT NULL DEFAULT 'Pendente',
  resolucao            TEXT         NULL,
  data_hora_resolucao  DATETIME     NULL,
  CONSTRAINT pk_alerta PRIMARY KEY (id_alerta),
  INDEX idx_alerta_status_data (status, data_hora),
  CONSTRAINT fk_alerta_equipamento FOREIGN KEY (id_equipamento)
    REFERENCES EQUIPAMENTO (id_equipamento)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_alerta_morador FOREIGN KEY (id_morador)
    REFERENCES MORADOR (id_morador)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_alerta_medicao FOREIGN KEY (id_medicao)
    REFERENCES MEDICAO (id_medicao)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT ck_alerta_status CHECK (status IN ('Pendente', 'Em andamento', 'Resolvido'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- =====================================================================
--  2. VIEWS  (os totais são calculados na hora, nunca gravados em tabela)
-- =====================================================================

-- 2.1 Consumo acumulado e custo estimado por equipamento.
--     Tarifa usada no projeto: R$ 0,85 por kWh.
CREATE OR REPLACE VIEW vw_consumo_por_equipamento AS
SELECT
  e.id_equipamento,
  e.nome                                              AS equipamento,
  e.tipo,
  l.nome                                              AS comodo,
  e.potencia                                          AS potencia_w,
  COUNT(m.id_medicao)                                 AS qtd_medicoes,
  COALESCE(SUM(m.consumo_kwh), 0)                     AS consumo_kwh,
  ROUND(COALESCE(SUM(m.consumo_kwh), 0) * 0.85, 2)    AS custo_estimado_rs,
  ROUND(COALESCE(SUM(m.consumo_kwh), 0)
        / NULLIF((SELECT SUM(consumo_kwh) FROM MEDICAO), 0) * 100, 1) AS participacao_pct
FROM EQUIPAMENTO e
JOIN `LOCAL` l            ON l.id_local = e.id_local
LEFT JOIN MEDICAO m       ON m.id_equipamento = e.id_equipamento
GROUP BY e.id_equipamento, e.nome, e.tipo, l.nome, e.potencia;

-- 2.2 Acompanhamento das metas por cômodo e período.
--     O consumo realizado considera a janela do período contada a partir da
--     ÚLTIMA medição registrada (Mensal = 30 dias, Semanal = 7 dias, Diário = 1 dia).
--     Em produção, troque MAX(data_hora) por NOW() se quiser a janela "ao vivo".
CREATE OR REPLACE VIEW vw_acompanhamento_metas_local AS
SELECT
  mc.id_meta,
  l.id_local,
  l.nome                                             AS comodo,
  mc.periodo,
  mc.consumo_maximo                                  AS meta_kwh,
  ROUND(COALESCE(SUM(m.consumo_kwh), 0), 2)          AS consumo_realizado_kwh,
  ROUND(COALESCE(SUM(m.consumo_kwh), 0) / mc.consumo_maximo * 100, 0) AS percentual_usado,
  CASE WHEN COALESCE(SUM(m.consumo_kwh), 0) > mc.consumo_maximo
       THEN ROUND(COALESCE(SUM(m.consumo_kwh), 0) / mc.consumo_maximo * 100 - 100, 0)
       ELSE 0 END                                    AS excedente_pct,
  CASE WHEN COALESCE(SUM(m.consumo_kwh), 0) > mc.consumo_maximo
       THEN 'Meta ultrapassada' ELSE 'Dentro do limite' END AS situacao
FROM META_CONSUMO mc
JOIN `LOCAL` l              ON l.id_local = mc.id_local
CROSS JOIN (SELECT MAX(data_hora) AS ref FROM MEDICAO) r
LEFT JOIN EQUIPAMENTO e     ON e.id_local = l.id_local
LEFT JOIN MEDICAO m         ON m.id_equipamento = e.id_equipamento
                           AND m.data_hora > DATE_SUB(r.ref, INTERVAL (CASE mc.periodo
                                                                         WHEN 'Mensal'  THEN 30
                                                                         WHEN 'Semanal' THEN 7
                                                                         ELSE 1 END) DAY)
GROUP BY mc.id_meta, l.id_local, l.nome, mc.periodo, mc.consumo_maximo;

-- =====================================================================
--  3. TRIGGERS E STORED PROCEDURE
-- =====================================================================
DELIMITER $$

-- 3.1 Depois de inserir uma medição: gera alertas automáticos quando
--     a leitura passa de 5,000 kWh OU a tensão sai da faixa de 110 V a 135 V.
CREATE TRIGGER trg_after_insert_medicao
AFTER INSERT ON MEDICAO
FOR EACH ROW
BEGIN
  DECLARE v_equipamento VARCHAR(100);
  DECLARE v_comodo      VARCHAR(100);

  SELECT e.nome, l.nome
    INTO v_equipamento, v_comodo
    FROM EQUIPAMENTO e
    JOIN `LOCAL` l ON l.id_local = e.id_local
   WHERE e.id_equipamento = NEW.id_equipamento;

  IF NEW.consumo_kwh > 5.000 THEN
    INSERT INTO ALERTA (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora, status)
    VALUES (NEW.id_equipamento, NEW.id_medicao, 'Consumo elevado',
            CONCAT('Consumo elevado em ', v_equipamento, ' (', v_comodo, '): ',
                   REPLACE(CAST(NEW.consumo_kwh AS CHAR), '.', ','),
                   ' kWh em uma única leitura (limite: 5,000 kWh).'),
            NEW.data_hora, 'Pendente');
  END IF;

  IF NEW.tensao_v IS NOT NULL AND (NEW.tensao_v < 110 OR NEW.tensao_v > 135) THEN
    INSERT INTO ALERTA (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora, status)
    VALUES (NEW.id_equipamento, NEW.id_medicao, 'Oscilação de tensão',
            CONCAT('Oscilação de tensão em ', v_equipamento, ' (', v_comodo, '): ',
                   REPLACE(CAST(NEW.tensao_v AS CHAR), '.', ','),
                   ' V, fora da faixa de 110 V a 135 V.'),
            NEW.data_hora, 'Pendente');
  END IF;
END$$

-- 3.2 Antes de atualizar um alerta: ao marcar como 'Resolvido', preenche
--     data_hora_resolucao automaticamente (se ela ainda estiver vazia).
CREATE TRIGGER trg_before_update_alerta
BEFORE UPDATE ON ALERTA
FOR EACH ROW
BEGIN
  IF NEW.status = 'Resolvido' AND NEW.data_hora_resolucao IS NULL THEN
    SET NEW.data_hora_resolucao = NOW();
  END IF;
END$$

-- 3.3 Registra uma medição (usada pela aplicação / dispositivo medidor).
--     Os alertas são criados pelo trigger trg_after_insert_medicao.
CREATE PROCEDURE sp_registrar_medicao (
  IN p_id_equipamento INT,
  IN p_consumo_kwh    DECIMAL(10,3),
  IN p_tensao_v       DECIMAL(6,2),
  IN p_data_hora      DATETIME
)
BEGIN
  DECLARE v_id_medicao INT;

  IF NOT EXISTS (SELECT 1 FROM EQUIPAMENTO WHERE id_equipamento = p_id_equipamento) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Equipamento não encontrado.';
  END IF;

  INSERT INTO MEDICAO (id_equipamento, consumo_kwh, tensao_v, data_hora)
  VALUES (p_id_equipamento, p_consumo_kwh, p_tensao_v, COALESCE(p_data_hora, NOW()));

  SET v_id_medicao = LAST_INSERT_ID();

  SELECT v_id_medicao AS id_medicao_registrada,
         (SELECT COUNT(*) FROM ALERTA WHERE id_medicao = v_id_medicao) AS alertas_gerados;
END$$

DELIMITER ;

-- =====================================================================
--  4. DML - CARGA DE DADOS
--     (as senhas são de demonstração e ficam gravadas como hash SHA-256)
-- =====================================================================

-- 4.1 MORADOR
INSERT INTO MORADOR (nome, email, senha, perfil) VALUES
  ('Ana Paula Souza',      'ana.souza@ecowatt.com',   SHA2('Eco@Ana#26', 256),    'Responsável'),
  ('Carlos Eduardo Souza', 'carlos.souza@ecowatt.com', SHA2('Eco@Carlos#26', 256), 'Morador'),
  ('Marina Souza Lima',    'marina.lima@ecowatt.com',  SHA2('Eco@Marina#26', 256), 'Morador');

-- 4.2 LOCAL
INSERT INTO `LOCAL` (nome, descricao) VALUES
  ('Quarto',   'Quarto principal, com ar-condicionado, computador e TV'),
  ('Banheiro', 'Banheiro social, com chuveiro elétrico e secador de cabelo'),
  ('Cozinha',  'Cozinha, com geladeira, micro-ondas e forno elétrico'),
  ('Sala',     'Sala de estar, com TV, ventilador e roteador Wi-Fi');

-- 4.3 EQUIPAMENTO (id_local: 1 = Quarto, 2 = Banheiro, 3 = Cozinha, 4 = Sala)
INSERT INTO EQUIPAMENTO (id_local, nome, tipo, potencia) VALUES
  (1, 'Ar-condicionado Split 9000 BTUs', 'Climatização',      1050.00),
  (1, 'Computador de mesa',              'Eletrônico',         300.00),
  (1, 'TV 40 polegadas',                 'Eletrônico',          90.00),
  (2, 'Chuveiro elétrico',               'Aquecimento',       5500.00),
  (2, 'Secador de cabelo',               'Cuidados pessoais', 1800.00),
  (3, 'Geladeira duplex',                'Eletrodoméstico',    150.00),
  (3, 'Micro-ondas',                     'Eletrodoméstico',   1200.00),
  (3, 'Forno elétrico',                  'Eletrodoméstico',   1500.00),
  (4, 'TV 55 polegadas',                 'Eletrônico',         120.00),
  (4, 'Ventilador de coluna',            'Climatização',        80.00),
  (4, 'Roteador Wi-Fi',                  'Eletrônico',          12.00);

-- 4.4 META_CONSUMO (todas definidas pela Responsável, id_morador = 1)
INSERT INTO META_CONSUMO (id_local, id_morador, consumo_maximo, periodo) VALUES
  (1, 1, 150.000, 'Mensal'),
  (2, 1,  90.000, 'Mensal'),
  (3, 1, 100.000, 'Mensal'),
  (4, 1,  80.000, 'Mensal'),
  (1, 1,  45.000, 'Semanal'),
  (2, 1,   6.000, 'Diário');

-- 4.5 MEDICAO: 150 leituras (de 21/10/2026 a 26/11/2026), total de 371,51 kWh.
--     Colunas: id_equipamento, consumo_kwh, tensao_v, data_hora.
--     As 6 primeiras leituras (21 a 24/10) são do tempo do registro manual, sem tensão.
--     O trigger trg_after_insert_medicao cria sozinho os alertas das leituras fora do normal.
INSERT INTO MEDICAO (id_equipamento, consumo_kwh, tensao_v, data_hora) VALUES
  ( 5, 3.23,   NULL, '2026-10-21 09:20:31'),
  ( 4, 0.87,   NULL, '2026-10-21 17:50:48'),
  ( 6, 2.71,   NULL, '2026-10-22 14:55:48'),
  ( 7, 2.88,   NULL, '2026-10-22 20:40:31'),
  ( 5, 0.92,   NULL, '2026-10-24 06:30:31'),
  ( 4, 0.70,   NULL, '2026-10-24 08:30:31'),
  ( 1, 4.31, 123.10, '2026-10-30 07:10:48'),
  ( 1, 4.79, 125.10, '2026-10-30 14:00:31'),
  ( 2, 3.75, 127.90, '2026-10-30 14:10:31'),
  ( 1, 2.96, 124.70, '2026-10-30 22:45:48'),
  ( 1, 3.43, 126.30, '2026-10-31 13:10:31'),
  ( 6, 2.38, 104.90, '2026-10-31 17:45:48'),
  ( 8, 1.74, 125.60, '2026-10-31 17:50:00'),
  ( 1, 4.78, 126.70, '2026-10-31 22:00:00'),
  ( 2, 3.83, 128.20, '2026-11-01 06:10:48'),
  ( 4, 1.85, 129.20, '2026-11-01 08:15:31'),
  ( 6, 1.80, 126.60, '2026-11-01 10:10:00'),
  ( 9, 1.52, 126.00, '2026-11-01 13:05:48'),
  ( 1, 4.41, 127.60, '2026-11-01 18:15:48'),
  ( 2, 2.72, 127.50, '2026-11-01 21:20:00'),
  ( 3, 2.70, 127.40, '2026-11-02 10:00:48'),
  ( 3, 4.69, 125.30, '2026-11-02 12:30:12'),
  ( 4, 2.70, 123.90, '2026-11-02 16:20:48'),
  ( 7, 0.77, 127.90, '2026-11-02 17:30:48'),
  ( 1, 3.34, 125.20, '2026-11-03 06:15:31'),
  ( 1, 4.16, 141.20, '2026-11-03 16:10:31'),
  ( 4, 2.33, 126.20, '2026-11-03 19:45:00'),
  ( 8, 1.11, 126.70, '2026-11-03 22:20:00'),
  ( 9, 0.60, 125.50, '2026-11-03 23:05:31'),
  (10, 2.79, 124.40, '2026-11-04 09:00:12'),
  ( 4, 0.83, 128.40, '2026-11-04 13:00:31'),
  ( 1, 2.23, 127.30, '2026-11-04 16:05:48'),
  ( 1, 4.21, 126.50, '2026-11-04 18:45:31'),
  ( 2, 2.64, 123.30, '2026-11-04 22:55:48'),
  ( 8, 2.71, 124.40, '2026-11-05 06:30:12'),
  ( 4, 2.47, 125.70, '2026-11-05 09:20:12'),
  ( 5, 2.46, 128.50, '2026-11-05 09:55:12'),
  ( 7, 0.86, 125.30, '2026-11-05 10:10:12'),
  ( 6, 1.93, 129.10, '2026-11-05 12:20:00'),
  ( 9, 2.80, 124.80, '2026-11-05 21:10:31'),
  ( 1, 4.59, 129.00, '2026-11-05 21:50:48'),
  ( 3, 4.27, 123.70, '2026-11-06 06:45:00'),
  ( 9, 2.65, 138.40, '2026-11-06 06:45:12'),
  ( 7, 1.79, 126.40, '2026-11-06 11:45:12'),
  ( 7, 2.15, 123.70, '2026-11-06 15:55:31'),
  ( 2, 4.04, 125.20, '2026-11-06 16:05:48'),
  ( 4, 2.91, 128.70, '2026-11-06 18:45:48'),
  ( 6, 0.55, 123.40, '2026-11-06 20:05:48'),
  (11, 1.71, 123.20, '2026-11-07 09:10:48'),
  (10, 2.33, 127.20, '2026-11-07 10:50:00'),
  (10, 0.75, 123.90, '2026-11-07 13:10:48'),
  (11, 2.03, 125.90, '2026-11-07 15:50:12'),
  ( 6, 0.55, 127.20, '2026-11-07 16:10:12'),
  (10, 2.78, 124.70, '2026-11-07 16:40:31'),
  ( 7, 0.81, 125.20, '2026-11-07 23:00:48'),
  ( 8, 1.74, 123.10, '2026-11-08 18:50:48'),
  ( 8, 2.53, 124.10, '2026-11-08 19:00:31'),
  ( 5, 3.32, 127.00, '2026-11-08 19:55:12'),
  ( 1, 3.80, 123.60, '2026-11-09 07:00:31'),
  ( 1, 3.78, 123.30, '2026-11-09 08:10:48'),
  (10, 2.73, 125.40, '2026-11-09 14:40:48'),
  ( 4, 1.95, 124.60, '2026-11-09 20:45:12'),
  ( 4, 2.41, 126.60, '2026-11-10 08:55:31'),
  (10, 2.50, 127.70, '2026-11-10 09:50:00'),
  ( 1, 3.18, 128.20, '2026-11-10 15:20:31'),
  ( 9, 1.98, 124.60, '2026-11-10 22:45:12'),
  ( 8, 2.11, 127.50, '2026-11-11 12:20:31'),
  ( 8, 0.80, 127.80, '2026-11-11 12:55:31'),
  ( 6, 2.02, 125.90, '2026-11-11 14:00:48'),
  (11, 1.87, 123.50, '2026-11-11 15:10:31'),
  ( 8, 0.63, 124.20, '2026-11-11 22:50:31'),
  ( 3, 4.07, 128.10, '2026-11-12 11:45:12'),
  ( 1, 4.35, 129.40, '2026-11-12 16:50:48'),
  ( 4, 2.64, 128.20, '2026-11-12 17:15:31'),
  ( 6, 2.01, 127.30, '2026-11-12 18:05:00'),
  ( 1, 3.81, 125.60, '2026-11-13 06:50:12'),
  (10, 3.01, 125.40, '2026-11-13 10:30:48'),
  ( 1, 4.24, 128.10, '2026-11-13 12:15:31'),
  ( 4, 1.17, 127.40, '2026-11-13 20:05:12'),
  ( 4, 1.41, 128.10, '2026-11-13 20:55:31'),
  ( 7, 2.50, 125.90, '2026-11-14 07:20:00'),
  ( 6, 2.74, 125.90, '2026-11-14 10:05:48'),
  ( 8, 1.41, 123.30, '2026-11-14 12:55:31'),
  ( 6, 0.97, 123.40, '2026-11-14 13:15:12'),
  ( 1, 4.84, 124.10, '2026-11-14 15:40:00'),
  ( 4, 1.54, 126.20, '2026-11-14 16:30:00'),
  ( 4, 0.80, 127.60, '2026-11-14 18:30:00'),
  ( 4, 1.78, 124.40, '2026-11-14 21:55:48'),
  ( 4, 1.25, 126.00, '2026-11-15 07:45:31'),
  ( 4, 1.38, 126.40, '2026-11-15 16:00:12'),
  ( 8, 1.27, 123.20, '2026-11-15 21:45:31'),
  ( 5, 2.49, 124.10, '2026-11-16 10:10:12'),
  ( 9, 1.61, 128.30, '2026-11-16 10:40:12'),
  (10, 0.76, 124.00, '2026-11-16 12:20:00'),
  ( 8, 1.99, 129.00, '2026-11-16 12:20:31'),
  ( 1, 4.67, 124.40, '2026-11-16 14:50:00'),
  ( 5, 0.95, 124.30, '2026-11-16 17:45:31'),
  ( 4, 2.09, 124.00, '2026-11-16 19:50:00'),
  ( 9, 3.04, 128.10, '2026-11-17 14:45:12'),
  ( 2, 2.18, 127.70, '2026-11-17 17:00:12'),
  ( 7, 1.30, 124.40, '2026-11-17 21:50:48'),
  ( 4, 0.89, 127.50, '2026-11-18 06:00:12'),
  ( 6, 0.66, 123.50, '2026-11-18 11:55:12'),
  (11, 2.53, 123.80, '2026-11-18 14:20:31'),
  ( 3, 3.13, 123.90, '2026-11-18 16:30:31'),
  ( 3, 2.90, 127.50, '2026-11-18 18:20:12'),
  ( 2, 2.74, 126.50, '2026-11-18 19:50:12'),
  ( 1, 4.26, 123.20, '2026-11-19 06:40:12'),
  ( 1, 3.89, 127.10, '2026-11-19 12:45:31'),
  (10, 1.40, 124.50, '2026-11-19 18:55:31'),
  ( 2, 2.36, 125.00, '2026-11-19 22:45:00'),
  ( 1, 3.94, 127.40, '2026-11-20 14:00:48'),
  ( 7, 2.10, 127.40, '2026-11-20 18:15:00'),
  ( 6, 2.41, 127.70, '2026-11-21 07:15:12'),
  ( 1, 3.40, 125.80, '2026-11-21 08:50:12'),
  ( 5, 0.60, 127.40, '2026-11-21 10:15:00'),
  ( 6, 1.18, 127.60, '2026-11-21 10:30:12'),
  ( 3, 3.94, 125.90, '2026-11-21 10:40:00'),
  ( 5, 3.18, 127.30, '2026-11-21 15:00:00'),
  ( 7, 2.33, 127.20, '2026-11-21 18:10:12'),
  ( 1, 2.59, 123.80, '2026-11-21 19:30:48'),
  ( 9, 2.49, 123.90, '2026-11-21 20:55:12'),
  ( 7, 2.73, 124.20, '2026-11-21 22:15:00'),
  ( 8, 2.37, 126.90, '2026-11-21 23:05:31'),
  ( 4, 5.65, 126.70, '2026-11-22 07:45:04'),
  ( 9, 1.87, 128.50, '2026-11-22 10:20:12'),
  ( 8, 5.10, 127.70, '2026-11-22 11:25:22'),
  ( 4, 5.20, 127.20, '2026-11-22 14:15:04'),
  ( 1, 4.65, 123.50, '2026-11-22 18:05:12'),
  ( 1, 5.40, 123.20, '2026-11-22 20:05:22'),
  ( 1, 3.85, 124.80, '2026-11-23 08:30:31'),
  (10, 1.51, 124.40, '2026-11-24 06:45:48'),
  ( 5, 1.54, 128.70, '2026-11-24 07:20:31'),
  ( 1, 3.71, 127.60, '2026-11-24 08:05:00'),
  ( 6, 1.17, 126.30, '2026-11-24 08:30:00'),
  ( 1, 4.78, 129.00, '2026-11-24 18:50:48'),
  ( 9, 1.25, 124.50, '2026-11-24 22:45:00'),
  ( 8, 2.20, 123.80, '2026-11-25 07:30:00'),
  ( 6, 2.54, 126.10, '2026-11-25 11:10:00'),
  ( 7, 1.47, 128.70, '2026-11-25 11:55:48'),
  ( 8, 0.60, 124.90, '2026-11-25 20:10:31'),
  (10, 0.67, 125.60, '2026-11-25 23:40:31'),
  (10, 1.99, 125.60, '2026-11-26 13:30:31'),
  (11, 1.94, 124.70, '2026-11-26 14:05:31'),
  (10, 1.84, 126.70, '2026-11-26 15:00:12'),
  (10, 3.45, 125.90, '2026-11-26 15:30:31'),
  ( 5, 0.96, 123.60, '2026-11-26 18:10:31'),
  ( 4, 1.50, 129.20, '2026-11-26 20:20:12'),
  ( 4, 1.75, 125.50, '2026-11-26 20:55:48'),
  (10, 3.46, 126.00, '2026-11-26 21:40:07');

-- 4.6 ALERTA: alertas criados pelo trigger acima + alertas inseridos pela aplicação
--     (a) meta mensal do Quarto ultrapassada (sem medição específica)
INSERT INTO ALERTA (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora, status)
VALUES (1, NULL, 'Meta excedida',
        'Meta mensal do cômodo Quarto ultrapassada (limite: 150,00 kWh). Maior consumo: Ar-condicionado Split 9000 BTUs.',
        '2026-11-22 20:05:22', 'Pendente');
--     (b) alerta geral, sem aparelho específico
INSERT INTO ALERTA (id_equipamento, id_morador, id_medicao, tipo_alerta, mensagem, data_hora, status, resolucao, data_hora_resolucao)
VALUES (NULL, 1, NULL, 'Falha de comunicação',
        'O dispositivo medidor ficou sem enviar leituras por cerca de 2 horas.',
        '2026-11-09 14:20:00', 'Resolvido',
        'Dispositivo medidor reiniciado e reconectado ao Wi-Fi.', '2026-11-09 16:05:00');

--     (c) resolução de alguns alertas (a Responsável e um morador acompanham)
UPDATE ALERTA SET status = 'Resolvido', id_morador = 1,
       resolucao = 'Oscilação causada por manutenção na rede da concessionária; tensão normalizada.',
       data_hora_resolucao = '2026-11-01 09:10:00'
 WHERE tipo_alerta = 'Oscilação de tensão' AND data_hora = '2026-10-31 17:45:48';

UPDATE ALERTA SET status = 'Resolvido', id_morador = 1,
       resolucao = 'Tomada do ar-condicionado trocada e circuito revisado por eletricista.',
       data_hora_resolucao = '2026-11-04 18:30:00'
 WHERE tipo_alerta = 'Oscilação de tensão' AND data_hora = '2026-11-03 16:10:31';

UPDATE ALERTA SET status = 'Em andamento', id_morador = 2,
       resolucao = 'Eletricista agendado para verificar a tomada da TV da sala.'
 WHERE tipo_alerta = 'Oscilação de tensão' AND data_hora = '2026-11-06 06:45:12';

-- =====================================================================
--  5. DCL - PERFIS DE ACESSO (GRANT / REVOKE)
-- =====================================================================
-- Troque as senhas abaixo antes de usar fora da apresentação.
CREATE USER IF NOT EXISTS 'ecowatt_dba'@'localhost'    IDENTIFIED BY 'Eco@Dba#2026x';
CREATE USER IF NOT EXISTS 'ecowatt_app'@'localhost'    IDENTIFIED BY 'Eco@App#2026x';
CREATE USER IF NOT EXISTS 'ecowatt_reader'@'localhost' IDENTIFIED BY 'Eco@Read#2026x';

-- 5.1 ecowatt_dba: administra todo o banco ecowatt_db
GRANT ALL PRIVILEGES ON ecowatt_db.* TO 'ecowatt_dba'@'localhost';

-- 5.2 ecowatt_app: usado pela aplicação (consulta, grava, altera e executa a procedure,
--     mas NÃO apaga registros)
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON ecowatt_db.* TO 'ecowatt_app'@'localhost';
REVOKE DELETE ON ecowatt_db.* FROM 'ecowatt_app'@'localhost';

-- 5.3 ecowatt_reader: somente leitura; não enxerga a coluna senha de MORADOR
GRANT SELECT ON ecowatt_db.`LOCAL`        TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.EQUIPAMENTO    TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.MEDICAO        TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.META_CONSUMO   TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.ALERTA         TO 'ecowatt_reader'@'localhost';
GRANT SELECT (id_morador, nome, email, perfil, data_cadastro)
                                          ON ecowatt_db.MORADOR TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.vw_consumo_por_equipamento     TO 'ecowatt_reader'@'localhost';
GRANT SELECT ON ecowatt_db.vw_acompanhamento_metas_local  TO 'ecowatt_reader'@'localhost';

FLUSH PRIVILEGES;
SET SQL_SAFE_UPDATES = 1;

-- Fim do script. Confira com: SHOW FULL TABLES;  e  SELECT COUNT(*) FROM MEDICAO;  (deve dar 150)
