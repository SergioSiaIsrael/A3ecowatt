CREATE OR REPLACE FUNCTION public.is_morador(_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.funcionario WHERE user_id = _uid)
$$;
REVOKE EXECUTE ON FUNCTION public.is_morador(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_morador(uuid) TO authenticated;

DROP POLICY IF EXISTS "moradores acessam" ON public.locais;
DROP POLICY IF EXISTS "moradores acessam" ON public.equipamento;
DROP POLICY IF EXISTS "moradores acessam" ON public.medicao;
DROP POLICY IF EXISTS "moradores acessam" ON public.alerta;
DROP POLICY IF EXISTS "moradores acessam" ON public.meta_consumo;
DROP POLICY IF EXISTS "ver moradores" ON public.funcionario;

CREATE POLICY "moradores acessam" ON public.locais FOR ALL TO authenticated
  USING (public.is_morador(auth.uid())) WITH CHECK (public.is_morador(auth.uid()));
CREATE POLICY "moradores acessam" ON public.equipamento FOR ALL TO authenticated
  USING (public.is_morador(auth.uid())) WITH CHECK (public.is_morador(auth.uid()));
CREATE POLICY "moradores acessam" ON public.medicao FOR ALL TO authenticated
  USING (public.is_morador(auth.uid())) WITH CHECK (public.is_morador(auth.uid()));
CREATE POLICY "moradores acessam" ON public.alerta FOR ALL TO authenticated
  USING (public.is_morador(auth.uid())) WITH CHECK (public.is_morador(auth.uid()));
CREATE POLICY "moradores acessam" ON public.meta_consumo FOR ALL TO authenticated
  USING (public.is_morador(auth.uid())) WITH CHECK (public.is_morador(auth.uid()));
CREATE POLICY "ver moradores" ON public.funcionario FOR SELECT TO authenticated
  USING (public.is_morador(auth.uid()));