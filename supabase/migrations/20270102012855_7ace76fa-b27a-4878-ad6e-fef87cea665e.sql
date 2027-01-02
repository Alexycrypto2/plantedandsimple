DROP POLICY "Public can read site settings" ON public.site_settings;
DROP POLICY "site_settings safe public read" ON public.site_settings;
CREATE POLICY "Public can read site settings" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('footer', 'free_popup', 'internal_linking', 'nav', 'trust_badges', 'why_choose'));