-- 161: seguimiento de estudios pedidos ("Ningún estudio sin volver").
-- Tabla aparte de medical_orders: no cambia la emisión de órdenes. Sin fila = "sin hacer".

CREATE TABLE IF NOT EXISTS public.medical_order_followups (
  order_id UUID PRIMARY KEY REFERENCES public.medical_orders(id) ON DELETE CASCADE,
  clinic_id UUID NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'received', 'reviewed', 'closed')),
  due_date DATE NOT NULL,
  received_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  close_reason TEXT
    CHECK (close_reason IN ('seen_in_visit', 'not_needed', 'patient_declined', 'unreachable')),
  reminder_count INTEGER NOT NULL DEFAULT 0 CHECK (reminder_count >= 0),
  last_reminder_at TIMESTAMPTZ,
  control_invited_at TIMESTAMPTZ,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT medical_order_followups_close_reason_required
    CHECK (status <> 'closed' OR close_reason IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_medical_order_followups_clinic_status
  ON public.medical_order_followups (clinic_id, status);

DROP TRIGGER IF EXISTS trg_medical_order_followups_updated_at ON public.medical_order_followups;
CREATE TRIGGER trg_medical_order_followups_updated_at
  BEFORE UPDATE ON public.medical_order_followups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.medical_order_followups ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.medical_order_followups FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.medical_order_followups TO authenticated;

DROP POLICY IF EXISTS medical_order_followups_select ON public.medical_order_followups;
CREATE POLICY medical_order_followups_select ON public.medical_order_followups
  FOR SELECT TO authenticated
  USING (public.is_superadmin() OR public.can_view_clinical(clinic_id));

-- El EXISTS impide asociar un seguimiento a una orden de otra clínica.
DROP POLICY IF EXISTS medical_order_followups_insert ON public.medical_order_followups;
CREATE POLICY medical_order_followups_insert ON public.medical_order_followups
  FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_superadmin() OR public.can_write_clinical(clinic_id))
    AND EXISTS (
      SELECT 1 FROM public.medical_orders o
      WHERE o.id = order_id AND o.clinic_id = medical_order_followups.clinic_id
    )
  );

DROP POLICY IF EXISTS medical_order_followups_update ON public.medical_order_followups;
CREATE POLICY medical_order_followups_update ON public.medical_order_followups
  FOR UPDATE TO authenticated
  USING (public.is_superadmin() OR public.can_write_clinical(clinic_id))
  WITH CHECK (
    (public.is_superadmin() OR public.can_write_clinical(clinic_id))
    AND EXISTS (
      SELECT 1 FROM public.medical_orders o
      WHERE o.id = order_id AND o.clinic_id = medical_order_followups.clinic_id
    )
  );

COMMENT ON TABLE public.medical_order_followups IS
  'Seguimiento de estudios pedidos hasta su revisión. Sin fila = sin hacer.';

NOTIFY pgrst, 'reload schema';
