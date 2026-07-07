DROP POLICY IF EXISTS "Owners can view their own vehicles" ON vehicles;
CREATE POLICY "Owners can view their own vehicles"
ON vehicles
FOR SELECT
TO authenticated
USING (owner_id = auth.uid());