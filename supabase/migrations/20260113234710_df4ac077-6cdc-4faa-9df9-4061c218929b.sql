-- Enable realtime for patients table (new leads)
ALTER PUBLICATION supabase_realtime ADD TABLE public.patients;

-- Enable realtime for appointments table (confirmed appointments)
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;