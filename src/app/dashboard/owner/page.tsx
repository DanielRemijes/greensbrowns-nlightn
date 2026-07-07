import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Truck, Package, Weight } from "lucide-react";
import { formatDateDDMMYYYY } from "@/lib/utils";

export default async function OwnerDashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "owner") redirect("/login");

  // Get all vehicles owned by this owner
  const { data: vehicles } = await supabase
    .from("vehicles")
    .select("id, registration_number, vehicle_type, capacity_kg")
    .eq("owner_id", user.id)
    .eq("is_active", true);

  const vehicleIds = vehicles?.map((v) => v.id) ?? [];

  // Get all completed pickups for those vehicles
  const { data: pickups } = vehicleIds.length > 0
    ? await supabase
        .from("pickups")
        .select(
          "id, pickup_number, scheduled_date, status, estimated_weight_kg, actual_weight_kg, vehicle_id"
        )
        .in("vehicle_id", vehicleIds)
        .in("status", ["processed", "accepted", "arrived_processor"])
        .order("scheduled_date", { ascending: false })
    : { data: [] };

  // Group pickups by date
  type PickupRow = NonNullable<typeof pickups>[number];
  const pickupsByDate: Record<string, PickupRow[]> = {};
  for (const pickup of pickups ?? []) {
    const date = pickup.scheduled_date;
    if (!pickupsByDate[date]) pickupsByDate[date] = [];
    pickupsByDate[date]!.push(pickup);
  }

  const totalPickups = pickups?.length ?? 0;
  const totalWeight = pickups?.reduce(
    (sum, p) => sum + (p.actual_weight_kg ?? p.estimated_weight_kg ?? 0),
    0
  ) ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${profile?.full_name ?? "Owner"}`}
        description="View your vehicle pickup activity"
      />

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Truck className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{vehicles?.length ?? 0}</p>
                <p className="text-sm text-muted-foreground">Vehicles</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Package className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{totalPickups}</p>
                <p className="text-sm text-muted-foreground">Total Pickups</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Weight className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{totalWeight.toFixed(0)} kg</p>
                <p className="text-sm text-muted-foreground">Total Weight</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Day-wise pickups */}
      {Object.keys(pickupsByDate).length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            No completed pickups yet for your vehicles.
          </CardContent>
        </Card>
      ) : (
        Object.entries(pickupsByDate).map(([date, dayPickups]) => {
          const dayWeight = dayPickups!.reduce(
            (sum, p) => sum + (p.actual_weight_kg ?? p.estimated_weight_kg ?? 0),
            0
          );
          return (
            <Card key={date}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>{formatDateDDMMYYYY(date)}</span>
                  <span className="text-sm font-normal text-muted-foreground">
                    {dayPickups!.length} pickup(s) · {dayWeight.toFixed(0)} kg
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pickup #</TableHead>
                      <TableHead>Vehicle</TableHead>
                      <TableHead>Weight</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dayPickups!.map((pickup) => {
                      const vehicle = vehicles?.find(
                        (v) => v.id === pickup.vehicle_id
                      );
                      return (
                        <TableRow key={pickup.id}>
                          <TableCell className="font-medium">
                            {pickup.pickup_number ?? "—"}
                          </TableCell>
                          <TableCell>
                            {vehicle?.registration_number ?? "—"}
                          </TableCell>
                          <TableCell>
                            {(
                              pickup.actual_weight_kg ??
                              pickup.estimated_weight_kg ??
                              0
                            ).toFixed(0)}{" "}
                            kg
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {pickup.status.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}