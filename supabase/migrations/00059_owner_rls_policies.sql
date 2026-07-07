-- Allow owners to view their own vehicles
DROP POLICY IF EXISTS "Owners can view their own vehicles" ON vehicles;
CREATE POLICY "Owners can view their own vehicles"
ON vehicles
FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

-- Allow owners to view pickups for their vehicles
DROP POLICY IF EXISTS "Owners can view pickups for their vehicles" ON pickups;
CREATE POLICY "Owners can view pickups for their vehicles"
ON pickups
FOR SELECT
TO authenticated
USING (
  vehicle_id IN (
    SELECT id FROM vehicles WHERE owner_id = auth.uid()
  )
);