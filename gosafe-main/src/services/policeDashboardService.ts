import { supabase } from "@/lib/supabase";

// Type interfaces for better type safety
interface DatabaseAlert {
  id: string;
  tourist_id: string;
  latitude: number;
  longitude: number;
  address?: string;
  alert_type: string;
  status: string;
  message?: string;
  blockchain_hash: string;
  timestamp: string;
  created_at: string;
  updated_at: string;
  digital_tourist_ids?: {
    tourist_name: string;
  };
}

interface PayloadData {
  eventType: string;
  new: Record<string, unknown>;
  old: Record<string, unknown>;
  schema: string;
  table: string;
}

export interface TouristCluster {
  id: string;
  area_name: string;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  tourist_count: number;
  risk_level: "low" | "medium" | "high" | "critical";
  cluster_date: string;
  hourly_data: Record<string, number>;
  last_updated: string;
}

export interface RiskZone {
  id: string;
  name: string;
  coordinates: Array<{ lat: number; lng: number }>;
  risk_level: "low" | "medium" | "high" | "critical";
  risk_factors: string[];
  incident_count: number;
  last_incident_date?: string;
  recommendations: string;
  active: boolean;
}

export interface MissingPerson {
  id: string;
  tourist_id: string;
  reported_by_user_id: string;
  case_number: string;
  status: "active" | "investigating" | "found" | "closed";
  last_known_location: {
    lat: number;
    lng: number;
    address: string;
    timestamp: string;
  };
  last_contact_time: string;
  missing_since: string;
  description?: string;
  circumstances?: string;
  physical_description?: string;
  clothing_description?: string;
  personal_belongings?: string;
  emergency_contacts: Record<string, unknown>;
  assigned_officer_id?: string;
  priority_level: "low" | "medium" | "high" | "critical";
  efir_generated: boolean;
  efir_number?: string;
  efir_data?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  // Joined data
  tourist_name?: string;
  assigned_officer_name?: string;
}

export interface CaseUpdate {
  id: string;
  missing_person_case_id: string;
  updated_by_user_id: string;
  update_type:
    | "investigation"
    | "sighting"
    | "evidence"
    | "contact"
    | "status_change";
  title: string;
  description: string;
  location?: {
    lat: number;
    lng: number;
    address: string;
  };
  evidence_files?: string[];
  created_at: string;
  // Joined data
  updated_by_name?: string;
}

export interface DigitalIDRecord {
  id: string;
  tourist_name: string;
  aadhaar_number: string;
  passport_number?: string;
  trip_itinerary: string;
  emergency_contacts: Record<string, unknown>;
  issued_at: string;
  valid_from: string;
  valid_to: string;
  blockchain_hash: string;
  status: "active" | "expired" | "revoked";
  created_at: string;
  updated_at: string;
  // Additional data
  current_location?: {
    lat: number;
    lng: number;
    timestamp: string;
  };
  active_alerts?: number;
}

export interface AlertHistory {
  id: string;
  tourist_id: string;
  latitude: number;
  longitude: number;
  address?: string;
  alert_type: "panic" | "medical" | "security" | "other";
  status: "active" | "responded" | "resolved";
  message?: string;
  blockchain_hash: string;
  timestamp: string;
  created_at: string;
  updated_at: string;
  // Joined data
  tourist_name?: string;
  response_time?: number; // in minutes
}

type MissingWorkflowStatus = MissingPerson["status"];
const MISSING_PERSON_TAG = "[MISSING_PERSON]";

class PoliceDashboardService {
  // Tourist Clusters and Heat Maps (using geo_fences as risk zones)
  async getTouristClusters(date?: string): Promise<TouristCluster[]> {
    try {
      // Generate clusters from tourist locations
      const { data: locations, error } = await supabase
        .from("tourist_locations")
        .select(
          `
          *,
          digital_tourist_ids!inner(tourist_name, status)
        `,
        )
        .gte(
          "timestamp",
          date || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        );

      if (error) throw error;

      // Simple clustering logic - group nearby locations
      const clusters: TouristCluster[] = [];
      const processed = new Set<string>();

      (locations || []).forEach((location) => {
        if (processed.has(location.id)) return;

        const lat = parseFloat(location.latitude.toString());
        const lng = parseFloat(location.longitude.toString());
        const nearbyLocations = (locations || []).filter((l) => {
          const distance = this.calculateDistance(
            lat,
            lng,
            parseFloat(l.latitude.toString()),
            parseFloat(l.longitude.toString()),
          );
          return distance <= 1000; // 1km radius
        });

        nearbyLocations.forEach((l) => processed.add(l.id));

        clusters.push({
          id: `cluster_${lat}_${lng}`,
          area_name: `Area ${clusters.length + 1}`,
          center_lat: lat,
          center_lng: lng,
          radius_meters: 1000,
          tourist_count: nearbyLocations.length,
          risk_level:
            nearbyLocations.length > 10
              ? "high"
              : nearbyLocations.length > 5
                ? "medium"
                : "low",
          cluster_date: date || new Date().toISOString().split("T")[0],
          hourly_data: {},
          last_updated: new Date().toISOString(),
        });
      });

      return clusters;
    } catch (error) {
      console.error("Error fetching tourist clusters:", error);
      return [];
    }
  }

  private calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  private mapMissingWorkflowToAlertStatus(
    status: MissingWorkflowStatus,
  ): "active" | "responded" | "resolved" {
    if (status === "active") return "active";
    if (status === "investigating") return "responded";
    return "resolved";
  }

  private mapAlertStatusToMissingWorkflow(
    status: "active" | "responded" | "resolved",
  ): MissingWorkflowStatus {
    if (status === "active") return "active";
    if (status === "responded") return "investigating";
    return "closed";
  }

  private buildMissingPersonMessage(payload: {
    caseNumber: string;
    workflowStatus: MissingWorkflowStatus;
    priority: MissingPerson["priority_level"];
    description?: string;
  }): string {
    const description = payload.description?.trim() || "No description";
    return `${MISSING_PERSON_TAG} case=${payload.caseNumber} workflow=${payload.workflowStatus} priority=${payload.priority} | ${description}`;
  }

  private parseMissingPersonMessage(
    message: string | null,
    fallbackStatus: "active" | "responded" | "resolved",
    fallbackId: string,
  ): {
    caseNumber: string;
    workflowStatus: MissingWorkflowStatus;
    priority: MissingPerson["priority_level"];
    description: string;
  } {
    const fallback = {
      caseNumber: `MP-${fallbackId.substring(0, 8)}`,
      workflowStatus: this.mapAlertStatusToMissingWorkflow(
        fallbackStatus,
      ) as MissingWorkflowStatus,
      priority: "medium" as MissingPerson["priority_level"],
      description: message || "",
    };

    if (!message) {
      return fallback;
    }

    const match = message.match(
      /^\[MISSING_PERSON\]\s+case=([^\s]+)\s+workflow=([^\s]+)\s+priority=([^\s]+)\s*\|\s*(.*)$/i,
    );

    if (!match) {
      return fallback;
    }

    const workflow = match[2] as MissingWorkflowStatus;
    const priority = match[3] as MissingPerson["priority_level"];
    const validWorkflow: MissingWorkflowStatus[] = [
      "active",
      "investigating",
      "found",
      "closed",
    ];
    const validPriority: MissingPerson["priority_level"][] = [
      "low",
      "medium",
      "high",
      "critical",
    ];

    return {
      caseNumber: match[1],
      workflowStatus: validWorkflow.includes(workflow)
        ? workflow
        : fallback.workflowStatus,
      priority: validPriority.includes(priority) ? priority : fallback.priority,
      description: match[4] || "",
    };
  }

  async updateTouristClusters(): Promise<void> {
    // This is handled dynamically in getTouristClusters
    return Promise.resolve();
  }

  async getRiskZones(): Promise<RiskZone[]> {
    try {
      const { data, error } = await supabase
        .from("geo_fences")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Convert geo_fences to risk zones format
      return (data || []).map((fence) => ({
        id: fence.id,
        name: fence.name,
        coordinates: Array.isArray(fence.coordinates)
          ? (fence.coordinates as Array<{ lat: number; lng: number }>)
          : [],
        risk_level: "medium" as const,
        risk_factors: fence.description ? [fence.description] : [],
        incident_count: 0,
        recommendations: fence.description || "Monitor this area",
        active: true,
      }));
    } catch (error) {
      console.error("Error fetching risk zones:", error);
      return [];
    }
  }

  async createRiskZone(
    riskZone: Omit<RiskZone, "id" | "incident_count" | "last_incident_date">,
  ): Promise<RiskZone> {
    try {
      const geoFenceType =
        riskZone.risk_level === "critical" || riskZone.risk_level === "high"
          ? "danger"
          : riskZone.risk_level === "medium"
            ? "restricted"
            : "safe";

      const { data, error } = await supabase
        .from("geo_fences")
        .insert([
          {
            name: riskZone.name,
            coordinates: riskZone.coordinates,
            type: geoFenceType,
            description: riskZone.recommendations,
          },
        ])
        .select()
        .single();

      if (error) throw error;

      return {
        id: data.id,
        name: data.name,
        coordinates: data.coordinates as Array<{ lat: number; lng: number }>,
        risk_level: riskZone.risk_level,
        risk_factors: riskZone.risk_factors,
        incident_count: 0,
        recommendations: data.description || "",
        active: true,
      };
    } catch (error) {
      console.error("Error creating risk zone:", error);
      throw error;
    }
  }

  // Digital ID Records Management
  async getDigitalIDRecords(filters?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ records: DigitalIDRecord[]; total: number }> {
    try {
      let query = supabase.from("digital_tourist_ids").select(
        `
          *,
          tourist_locations!inner(
            latitude,
            longitude,
            timestamp
          )
        `,
        { count: "exact" },
      );

      // Apply filters
      if (filters?.status) {
        query = query.eq("status", filters.status);
      }

      if (filters?.search) {
        query = query.or(
          `tourist_name.ilike.%${filters.search}%,aadhaar_number.ilike.%${filters.search}%`,
        );
      }

      // Get total count
      const { count } = await query;

      // Apply pagination
      if (filters?.limit) {
        query = query.limit(filters.limit);
      }
      if (filters?.offset) {
        query = query.range(
          filters.offset,
          filters.offset + (filters.limit || 10) - 1,
        );
      }

      const { data, error } = await query.order("created_at", {
        ascending: false,
      });

      if (error) throw error;

      // Process data to include current location and active alerts
      const processedData = await Promise.all(
        (data || []).map(async (record) => {
          // Get current location (most recent)
          const { data: locationData } = await supabase
            .from("tourist_locations")
            .select("latitude, longitude, timestamp")
            .eq("tourist_id", record.id)
            .order("timestamp", { ascending: false })
            .limit(1);

          // Get active alerts count
          const { count: alertsCount } = await supabase
            .from("sos_alerts")
            .select("*", { count: "exact", head: true })
            .eq("tourist_id", record.id)
            .eq("status", "active");

          return {
            ...record,
            status: record.status as "active" | "expired" | "revoked",
            emergency_contacts:
              (record.emergency_contacts as Record<string, unknown>) || {},
            current_location: locationData?.[0]
              ? {
                  lat: locationData[0].latitude,
                  lng: locationData[0].longitude,
                  timestamp: locationData[0].timestamp,
                }
              : undefined,
            active_alerts: alertsCount || 0,
          };
        }),
      );

      return {
        records: processedData,
        total: count || 0,
      };
    } catch (error) {
      console.error("Error fetching digital ID records:", error);
      return { records: [], total: 0 };
    }
  }

  async getDigitalIDRecord(id: string): Promise<DigitalIDRecord | null> {
    try {
      const { data, error } = await supabase
        .from("digital_tourist_ids")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;
      return {
        ...data,
        status: data.status as "active" | "expired" | "revoked",
        emergency_contacts:
          (data.emergency_contacts as Record<string, unknown>) || {},
      };
    } catch (error) {
      console.error("Error fetching digital ID record:", error);
      return null;
    }
  }

  // Alert History Management
  async getAlertHistory(filters?: {
    tourist_id?: string;
    status?: string;
    alert_type?: string;
    date_from?: string;
    date_to?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ alerts: AlertHistory[]; total: number }> {
    try {
      let query = supabase.from("sos_alerts").select(
        `
          *,
          digital_tourist_ids!inner(tourist_name)
        `,
        { count: "exact" },
      );

      // Apply filters
      if (filters?.tourist_id) {
        query = query.eq("tourist_id", filters.tourist_id);
      }
      if (filters?.status) {
        query = query.eq("status", filters.status);
      }
      if (filters?.alert_type) {
        if (filters.alert_type === "missing_person") {
          query = query
            .eq("alert_type", "other")
            .ilike("message", "[MISSING_PERSON]%");
        } else {
          query = query.eq("alert_type", filters.alert_type);
        }
      }
      if (filters?.date_from) {
        query = query.gte("timestamp", filters.date_from);
      }
      if (filters?.date_to) {
        query = query.lte("timestamp", filters.date_to);
      }

      // Get total count
      const { count } = await query;

      // Apply pagination
      if (filters?.limit) {
        query = query.limit(filters.limit);
      }
      if (filters?.offset) {
        query = query.range(
          filters.offset,
          filters.offset + (filters.limit || 10) - 1,
        );
      }

      const { data, error } = await query.order("timestamp", {
        ascending: false,
      });

      if (error) throw error;

      // Process data to include response time calculation
      const processedData = (data || []).map((alert) => {
        let response_time;
        if (alert.status !== "active") {
          // Calculate response time based on updated_at vs timestamp
          const alertTime = new Date(alert.timestamp);
          const responseTime = new Date(alert.updated_at);
          response_time = Math.round(
            (responseTime.getTime() - alertTime.getTime()) / (1000 * 60),
          );
        }

        return {
          ...alert,
          alert_type: alert.alert_type as
            | "panic"
            | "medical"
            | "security"
            | "other",
          status: alert.status as "active" | "responded" | "resolved",
          tourist_name: (alert as DatabaseAlert).digital_tourist_ids
            ?.tourist_name,
          response_time,
        };
      });

      return {
        alerts: processedData,
        total: count || 0,
      };
    } catch (error) {
      console.error("Error fetching alert history:", error);
      return { alerts: [], total: 0 };
    }
  }

  // Missing Persons and E-FIR Management
  async getMissingPersons(filters?: {
    status?: string;
    priority_level?: string;
    assigned_officer_id?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ cases: MissingPerson[]; total: number }> {
    try {
      let query = supabase
        .from("missing_persons")
        .select(`*, digital_tourist_ids!inner(tourist_name)`, {
          count: "exact",
        });

      if (filters?.status) query = query.eq("status", filters.status);
      if (filters?.priority_level)
        query = query.eq("priority_level", filters.priority_level);
      if (filters?.assigned_officer_id)
        query = query.eq("assigned_officer_id", filters.assigned_officer_id);
      if (filters?.limit) query = query.limit(filters.limit);
      if (filters?.offset && filters?.limit) {
        query = query.range(filters.offset, filters.offset + filters.limit - 1);
      }

      const { data, error, count } = await query.order("created_at", {
        ascending: false,
      });
      if (error) throw error;

      const cases: MissingPerson[] = (data || []).map((row) => ({
        ...row,
        tourist_name: (
          row as typeof row & { digital_tourist_ids?: { tourist_name: string } }
        ).digital_tourist_ids?.tourist_name,
      }));

      return { cases, total: count || 0 };
    } catch (error) {
      console.error("Error fetching missing persons:", error);
      return { cases: [], total: 0 };
    }
  }

  async createMissingPersonCase(
    caseData: Omit<
      MissingPerson,
      "id" | "case_number" | "efir_generated" | "created_at" | "updated_at"
    >,
  ): Promise<MissingPerson> {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const reportedById = authData?.user?.id || caseData.reported_by_user_id;

      const { data: caseNumResult } = await supabase.rpc(
        "generate_case_number",
      );
      const caseNumber =
        (caseNumResult as string) ||
        `MP${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

      const { data, error } = await supabase
        .from("missing_persons")
        .insert([
          {
            tourist_id: caseData.tourist_id,
            reported_by_user_id: reportedById,
            case_number: caseNumber,
            status: caseData.status || "active",
            last_known_location: caseData.last_known_location,
            last_contact_time: caseData.last_contact_time,
            missing_since: caseData.missing_since,
            description: caseData.description,
            circumstances: caseData.circumstances,
            physical_description: caseData.physical_description,
            clothing_description: caseData.clothing_description,
            personal_belongings: caseData.personal_belongings,
            emergency_contacts: caseData.emergency_contacts || [],
            assigned_officer_id: caseData.assigned_officer_id,
            priority_level: caseData.priority_level || "medium",
            efir_generated: false,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data as unknown as MissingPerson;
    } catch (error) {
      console.error("Error creating missing person case:", error);
      throw error;
    }
  }

  private async generateBlockchainHash(
    data: Record<string, unknown>,
  ): Promise<string> {
    const { data: hash, error } = await supabase.rpc(
      "generate_blockchain_hash",
      {
        data: JSON.stringify(data),
      },
    );

    if (error) {
      // Fallback hash generation
      return `hash_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    return hash;
  }

  async generateEFIR(missingPersonId: string): Promise<{
    efir_number: string;
    case_details: Record<string, unknown>;
    generated_at: string;
  }> {
    try {
      const { data: efirData, error } = await supabase.rpc(
        "generate_efir_data",
        {
          missing_person_id: missingPersonId,
        },
      );

      if (error) throw error;

      const typedData = efirData as Record<string, unknown>;
      const efirNumber = typedData.efir_number as string;

      await supabase
        .from("missing_persons")
        .update({
          efir_generated: true,
          efir_number: efirNumber,
          efir_data: efirData,
        })
        .eq("id", missingPersonId);

      return {
        efir_number: efirNumber,
        case_details: typedData,
        generated_at: new Date().toISOString(),
      };
    } catch (error) {
      console.error("Error generating E-FIR:", error);
      throw error;
    }
  }

  async addCaseUpdate(
    update: Omit<CaseUpdate, "id" | "created_at">,
  ): Promise<CaseUpdate> {
    try {
      const { data: authData } = await supabase.auth.getUser();
      const updatedById = authData?.user?.id || update.updated_by_user_id;

      const { data, error } = await supabase
        .from("case_updates")
        .insert([
          {
            missing_person_case_id: update.missing_person_case_id,
            updated_by_user_id: updatedById,
            update_type: update.update_type,
            title: update.title,
            description: update.description,
            location: update.location || null,
            evidence_files: update.evidence_files || null,
          },
        ])
        .select()
        .single();

      if (error) throw error;
      return data as unknown as CaseUpdate;
    } catch (error) {
      console.error("Error adding case update:", error);
      throw error;
    }
  }

  async getCaseUpdates(missingPersonCaseId: string): Promise<CaseUpdate[]> {
    try {
      const { data, error } = await supabase
        .from("case_updates")
        .select("*")
        .eq("missing_person_case_id", missingPersonCaseId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as CaseUpdate[];
    } catch (error) {
      console.error("Error fetching case updates:", error);
      return [];
    }
  }

  // Real-time subscriptions
  subscribeToClusters(callback: (payload: PayloadData) => void) {
    return supabase
      .channel("tourist_clusters")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tourist_locations" },
        callback,
      )
      .subscribe();
  }

  subscribeToMissingPersons(callback: (payload: PayloadData) => void) {
    return supabase
      .channel("missing_persons")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "missing_persons" },
        callback,
      )
      .subscribe();
  }

  subscribeToAlerts(callback: (payload: PayloadData) => void) {
    return supabase
      .channel("sos_alerts")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "sos_alerts" },
        callback,
      )
      .subscribe();
  }

  // Dashboard Statistics
  async getDashboardStats(): Promise<{
    total_tourists: number;
    active_alerts: number;
    missing_persons: number;
    risk_zones: number;
    response_time_avg: number;
    recent_incidents: number;
  }> {
    try {
      const [
        { count: totalTourists },
        { count: activeAlerts },
        { count: missingPersons },
        { count: riskZones },
        recentIncidents,
        responseTimeData,
      ] = await Promise.all([
        supabase
          .from("digital_tourist_ids")
          .select("*", { count: "exact", head: true })
          .eq("status", "active"),
        supabase
          .from("sos_alerts")
          .select("*", { count: "exact", head: true })
          .eq("status", "active"),
        supabase
          .from("missing_persons")
          .select("*", { count: "exact", head: true })
          .in("status", ["active", "investigating"]),
        supabase
          .from("risk_zones")
          .select("*", { count: "exact", head: true })
          .eq("active", true),
        supabase
          .from("sos_alerts")
          .select("*", { count: "exact", head: true })
          .gte(
            "timestamp",
            new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          ),
        supabase
          .from("sos_alerts")
          .select("timestamp, updated_at")
          .neq("status", "active"),
      ]);

      // Calculate average response time
      let avgResponseTime = 0;
      if (responseTimeData.data && responseTimeData.data.length > 0) {
        const responseTimes = responseTimeData.data.map((alert) => {
          const alertTime = new Date(alert.timestamp);
          const responseTime = new Date(alert.updated_at);
          return (responseTime.getTime() - alertTime.getTime()) / (1000 * 60); // minutes
        });
        avgResponseTime =
          responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      }

      return {
        total_tourists: totalTourists || 0,
        active_alerts: activeAlerts || 0,
        missing_persons: missingPersons || 0,
        risk_zones: riskZones || 0,
        response_time_avg: Math.round(avgResponseTime),
        recent_incidents: recentIncidents.count || 0,
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      return {
        total_tourists: 0,
        active_alerts: 0,
        missing_persons: 0,
        risk_zones: 0,
        response_time_avg: 0,
        recent_incidents: 0,
      };
    }
  }
}

export const policeDashboardService = new PoliceDashboardService();
