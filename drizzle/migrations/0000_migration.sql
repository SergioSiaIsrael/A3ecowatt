-- EcoWatt: 6 tabelas do DER
CREATE TABLE public.locais (
  id_local SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  descricao TEXT,
  data_cadastro TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.funcionario (
  id_funcionario SERIAL PRIMARY KEY,
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  cargo VARCHAR(50) NOT NULL DEFAULT 'Morador',
  data_cadastro TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.equipamento (
  id_equipamento SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  potencia DECIMAL(10,2) NOT NULL CHECK (potencia > 0),
  id_local INT NOT NULL REFERENCES public.locais(id_local) ON DELETE RESTRICT,
  data_cadastro TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.medicao (
  id_medicao SERIAL PRIMARY KEY,
  id_equipamento INT NOT NULL REFERENCES public.equipamento(id_equipamento) ON DELETE CASCADE,
  consumo_kwh DECIMAL(10,3) NOT NULL CHECK (consumo_kwh > 0),
  data_hora TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_medicao_eq_data ON public.medicao(id_equipamento, data_hora);
CREATE TABLE public.meta_consumo (
  id_meta SERIAL PRIMARY KEY,
  id_local INT NOT NULL REFERENCES public.locais(id_local) ON DELETE CASCADE,
  id_funcionario INT REFERENCES public.funcionario(id_funcionario) ON DELETE SET NULL,
  consumo_maximo DECIMAL(10,3) NOT NULL CHECK (consumo_maximo > 0),
  periodo VARCHAR(50) NOT NULL CHECK (periodo IN ('Diário','Semanal','Mensal')),
  data_cadastro TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE public.alerta (
  id_alerta SERIAL PRIMARY KEY,
  id_equipamento INT NOT NULL REFERENCES public.equipamento(id_equipamento) ON DELETE CASCADE,
  id_funcionario INT REFERENCES public.funcionario(id_funcionario) ON DELETE SET NULL,
  id_medicao INT REFERENCES public.medicao(id_medicao) ON DELETE SET NULL,
  tipo_alerta VARCHAR(50) NOT NULL,
  mensagem TEXT NOT NULL,
  data_hora TIMESTAMPTZ NOT NULL DEFAULT now(),
  status VARCHAR(30) NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente','Resolvido')),
  resolucao TEXT,
  data_hora_resolucao TIMESTAMPTZ
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.locais, public.funcionario, public.equipamento, public.medicao, public.meta_consumo, public.alerta TO authenticated;
GRANT ALL ON public.locais, public.funcionario, public.equipamento, public.medicao, public.meta_consumo, public.alerta TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

ALTER TABLE public.locais ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funcionario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipamento ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_consumo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerta ENABLE ROW LEVEL SECURITY;

-- Casa compartilhada: todo morador logado vê e edita os dados da casa
CREATE POLICY "moradores acessam" ON public.locais FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "moradores acessam" ON public.equipamento FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "moradores acessam" ON public.medicao FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "moradores acessam" ON public.meta_consumo FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "moradores acessam" ON public.alerta FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "ver moradores" ON public.funcionario FOR SELECT TO authenticated USING (true);
CREATE POLICY "editar proprio perfil" ON public.funcionario FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Cadastro: cria o morador ao criar a conta (senha fica criptografada no sistema de autenticação)
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.funcionario (user_id, nome, email, cargo)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email,'@',1)), NEW.email, 'Morador')
  ON CONFLICT (email) DO UPDATE SET user_id = EXCLUDED.user_id;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Regra de negócio RF06: gerar alertas a cada nova medição
CREATE OR REPLACE FUNCTION public.gerar_alertas() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  eq public.equipamento%ROWTYPE;
  esperado NUMERIC;
  m RECORD;
  total NUMERIC;
  dias INT;
BEGIN
  SELECT * INTO eq FROM public.equipamento WHERE id_equipamento = NEW.id_equipamento;
  esperado := eq.potencia * 24 / 1000 * 0.5;
  IF NEW.consumo_kwh > esperado THEN
    INSERT INTO public.alerta (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora)
    VALUES (eq.id_equipamento, NEW.id_medicao, 'Consumo anômalo',
      format('%s registrou %s kWh, acima do esperado (%s kWh).', eq.nome, round(NEW.consumo_kwh,2), round(esperado,1)), NEW.data_hora);
  END IF;
  FOR m IN SELECT mc.*, l.nome AS local_nome FROM public.meta_consumo mc JOIN public.locais l USING (id_local) WHERE mc.id_local = eq.id_local LOOP
    dias := CASE m.periodo WHEN 'Diário' THEN 1 WHEN 'Semanal' THEN 7 ELSE 30 END;
    SELECT COALESCE(SUM(md.consumo_kwh),0) INTO total
      FROM public.medicao md JOIN public.equipamento e USING (id_equipamento)
      WHERE e.id_local = m.id_local AND md.data_hora > NEW.data_hora - make_interval(days => dias) AND md.data_hora <= NEW.data_hora;
    IF total > m.consumo_maximo THEN
      INSERT INTO public.alerta (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora)
      VALUES (eq.id_equipamento, NEW.id_medicao, 'Meta excedida',
        format('%s atingiu %s kWh, acima da meta %s de %s kWh.', m.local_nome, round(total,1), lower(m.periodo), m.consumo_maximo), NEW.data_hora);
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_gerar_alertas AFTER INSERT ON public.medicao FOR EACH ROW EXECUTE FUNCTION public.gerar_alertas();

-- Dados de exemplo
INSERT INTO public.locais (nome, descricao) VALUES
 ('Cozinha','Eletrodomésticos de cozinha'),('Sala','Sala de estar e TV'),('Quarto','Quarto principal'),('Banheiro','Chuveiro e secador');
INSERT INTO public.equipamento (nome, tipo, potencia, id_local) VALUES
 ('Geladeira','Refrigeração',150,1),('Micro-ondas','Cozinha',1200,1),('Smart TV','Eletrônico',120,2),
 ('Ar-condicionado','Climatização',1400,3),('Chuveiro elétrico','Aquecimento',5500,4);
ALTER TABLE public.medicao DISABLE TRIGGER trg_gerar_alertas;
INSERT INTO public.medicao (id_equipamento, consumo_kwh, data_hora)
SELECT e.id, round((e.base * (0.7 + random()*0.6) * CASE WHEN d = 3 AND e.id = 4 THEN 2.8 ELSE 1 END)::numeric, 2),
       date_trunc('day', now()) + interval '12 hours' - make_interval(days => d)
FROM generate_series(0,29) d
CROSS JOIN (VALUES (1,1.6),(2,0.6),(3,0.5),(4,5.5),(5,4.2)) AS e(id, base);
ALTER TABLE public.medicao ENABLE TRIGGER trg_gerar_alertas;
INSERT INTO public.meta_consumo (id_local, consumo_maximo, periodo) VALUES (1,80,'Mensal'),(3,150,'Mensal'),(4,110,'Mensal');
INSERT INTO public.alerta (id_equipamento, id_medicao, tipo_alerta, mensagem, data_hora)
SELECT 4, id_medicao, 'Consumo anômalo', format('Ar-condicionado consumiu %s kWh em um dia, acima do esperado.', consumo_kwh), data_hora
FROM public.medicao WHERE id_equipamento = 4 AND data_hora::date = (now() - interval '3 days')::date;
INSERT INTO public.alerta (id_equipamento, tipo_alerta, mensagem, data_hora, status, resolucao, data_hora_resolucao)
VALUES (5,'Meta excedida','Banheiro ultrapassou a meta semanal.', now() - interval '12 days','Resolvido','Banhos mais curtos combinados com a família.', now() - interval '11 days');