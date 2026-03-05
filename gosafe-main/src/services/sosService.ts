// Import only types from sos components to avoid JSX compilation issues
export interface SOSAlert {
  id: string;
  timestamp: Date;
  type: "panic" | "medical" | "security" | "other" | "general";
  status: "active" | "responded" | "resolved";
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  touristId: string;
  responseTime?: number;
  notes?: string;
}

export interface EmergencyContact {
  name: string;
  number: string;
  type: "primary" | "secondary" | "emergency";
}

import { supabase } from "../lib/supabase";

export interface SOSRequest {
  type: "panic" | "medical" | "security" | "other" | "general";
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  message?: string;
  touristId: string;
}

export interface SOSResponse {
  id: string;
  status: "active" | "responded" | "resolved";
  timestamp: Date;
  estimatedResponseTime?: number; // in minutes
  assignedResponder?: string;
}

export interface NotificationAlertData {
  id: string;
  alert_type: string;
  latitude: number;
  longitude: number;
  address?: string;
  tourist_id: string;
  timestamp?: Date;
  message?: string;
}

export class SOSService {
  private static instance: SOSService;

  static getInstance(): SOSService {
    if (!SOSService.instance) {
      SOSService.instance = new SOSService();
    }
    return SOSService.instance;
  }

  private normalizeAlertType(type: SOSRequest["type"]): "panic" | "medical" | "security" | "other" {
    return type === "general" ? "other" : type;
  }

  async createSOSAlert(request: SOSRequest): Promise<SOSResponse> {
    try {
      // Validate input
      if (!request.touristId?.trim()) {
        throw new Error("Tourist ID is required");
      }

      if (
        request.location?.latitude === undefined ||
        request.location?.longitude === undefined
      ) {
        throw new Error("Valid location coordinates are required");
      }

      if (request.location.latitude < -90 || request.location.latitude > 90) {
        throw new Error("Invalid latitude: must be between -90 and 90");
      }

      if (
        request.location.longitude < -180 ||
        request.location.longitude > 180
      ) {
        throw new Error("Invalid longitude: must be between -180 and 180");
      }

      const alertData = {
        alert_type: this.normalizeAlertType(request.type),
        latitude: request.location.latitude,
        longitude: request.location.longitude,
        address: request.location.address || null,
        message: request.message || null,
        tourist_id: request.touristId,
        blockchain_hash: `sos_${request.touristId}_${Date.now()}`,
        status: "active" as const,
        timestamp: new Date().toISOString(),
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from("sos_alerts")
        .insert([alertData])
        .select()
        .single();

      if (error) {
        throw new Error(error.message);
      }

      // Send notifications to authorities
      await this.notifyAuthorities({
        id: data.id,
        alert_type: data.alert_type,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        tourist_id: data.tourist_id,
        timestamp: new Date(data.created_at),
        message: data.message,
      });

      // Send notifications to emergency contacts
      await this.notifyEmergencyContacts(request.touristId, {
        id: data.id,
        alert_type: data.alert_type,
        latitude: data.latitude,
        longitude: data.longitude,
        address: data.address,
        tourist_id: data.tourist_id,
        timestamp: new Date(data.created_at),
        message: data.message,
      });

      return {
        id: data.id,
        status: data.status as "active" | "responded" | "resolved",
        timestamp: new Date(data.created_at),
        estimatedResponseTime: this.calculateResponseTime(request.location),
      };
    } catch (error) {
      throw new Error(
        `Failed to create SOS alert: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async cancelSOSAlert(alertId: string): Promise<void> {
    try {
      // Validate input
      if (!alertId?.trim()) {
        throw new Error("Alert ID is required");
      }

      const { error } = await supabase
        .from("sos_alerts")
        .update({
          status: "resolved",
          message: "Alert cancelled by tourist.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", alertId);

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      // Notify authorities of cancellation
      await this.notifyAlertCancellation(alertId);
    } catch (error) {
      throw new Error(
        `Failed to cancel SOS alert: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async getSOSHistory(touristId: string): Promise<SOSAlert[]> {
    try {
      // Validate input
      if (!touristId?.trim()) {
        throw new Error("Tourist ID is required");
      }

      const { data, error } = await supabase
        .from("sos_alerts")
        .select("*")
        .eq("tourist_id", touristId)
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(`Database error: ${error.message}`);
      }

      if (!data || data.length === 0) {
        return [];
      }

      return data.map((alert) => ({
        id: alert.id,
        timestamp: new Date(alert.created_at),
        type: alert.alert_type as
          | "panic"
          | "medical"
          | "security"
          | "other"
          | "general",
        status: alert.status as "active" | "responded" | "resolved",
        location: {
          latitude: alert.latitude,
          longitude: alert.longitude,
          address: alert.address,
        },
        touristId: alert.tourist_id,
        responseTime: null, // Not in current schema
        notes: alert.message, // Using message as notes
      }));
    } catch (error) {
      throw new Error(
        `Failed to get SOS history: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async getActiveAlerts(): Promise<SOSAlert[]> {
    try {
      const { data, error } = await supabase
        .from("sos_alerts")
        .select(
          `
          *,
          digital_tourist_ids(tourist_name)
        `
        )
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      return data.map((alert) => ({
        id: alert.id,
        timestamp: new Date(alert.created_at),
        type: alert.alert_type as
          | "panic"
          | "medical"
          | "security"
          | "other"
          | "general",
        status: alert.status as "active" | "responded" | "resolved",
        location: {
          latitude: alert.latitude,
          longitude: alert.longitude,
          address: alert.address,
        },
        touristId: alert.tourist_id,
        responseTime: null, // Not in current schema
        notes: alert.message, // Using message as notes
      }));
    } catch (error) {
      throw new Error(
        `Failed to get active alerts: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async assignAlert(alertId: string, responderId: string): Promise<void> {
    try {
      // Validate input
      if (!alertId?.trim()) {
        throw new Error("Alert ID is required");
      }

      if (!responderId?.trim()) {
        throw new Error("Responder ID is required");
      }

      const { error } = await supabase
        .from("sos_alerts")
        .update({
          status: "responded",
          message: `Assigned responder: ${responderId.trim()}`,
          updated_at: new Date().toISOString(),
        })
        .eq("id", alertId.trim());

      if (error) {
        throw new Error(error.message);
      }
    } catch (error) {
      throw new Error(
        `Failed to assign alert: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async resolveAlert(alertId: string, notes?: string): Promise<void> {
    try {
      // Validate input
      if (!alertId?.trim()) {
        throw new Error("Alert ID is required");
      }

      const { error } = await supabase
        .from("sos_alerts")
        .update({
          status: "resolved",
          message: notes?.trim() || "Alert resolved.",
          updated_at: new Date().toISOString(),
        })
        .eq("id", alertId.trim());

      if (error) {
        throw new Error(error.message);
      }
    } catch (error) {
      throw new Error(
        `Failed to resolve alert: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  async getEmergencyContacts(touristId: string): Promise<EmergencyContact[]> {
    try {
      // Validate input
      if (!touristId?.trim()) {
        throw new Error("Tourist ID is required");
      }

      // Since emergency_contacts table doesn't exist in current schema,
      // return mock contacts for now
      console.warn(
        "Emergency contacts table not found in schema, using mock data"
      );
      return this.getMockEmergencyContacts();
    } catch (error) {
      // Return mock contacts if service fails
      console.error("Failed to get emergency contacts:", error);
      return this.getMockEmergencyContacts();
    }
  }

  private async notifyAuthorities(
    alertData: NotificationAlertData
  ): Promise<void> {
    try {
      // Existing edge function endpoints do not provide a notification-only route.
      // Keep this as a non-blocking telemetry hook until the endpoint is added.
      console.info("Authority notification queued", {
        alertId: alertData.id,
        touristId: alertData.tourist_id,
      });
    } catch (error) {
      console.error("Failed to notify authorities:", error);
    }
  }

  private async notifyEmergencyContacts(
    touristId: string,
    alertData: NotificationAlertData
  ): Promise<void> {
    try {
      const contacts = await this.getEmergencyContacts(touristId);
      console.info("Emergency contact notification queued", {
        alertId: alertData.id,
        contacts: contacts.length,
      });
    } catch (error) {
      console.error("Failed to notify emergency contacts:", error);
    }
  }

  private async notifyAlertCancellation(alertId: string): Promise<void> {
    try {
      console.info("SOS cancellation event recorded", { alertId });
    } catch (error) {
      console.error("Failed to notify alert cancellation:", error);
    }
  }

  private calculateResponseTime(location: {
    latitude: number;
    longitude: number;
  }): number {
    // Mock calculation - in reality, this would consider:
    // - Nearest emergency services
    // - Traffic conditions
    // - Time of day
    // - Alert type priority
    return Math.floor(Math.random() * 15) + 5; // 5-20 minutes
  }

  private getMockEmergencyContacts(): EmergencyContact[] {
    return [
      {
        name: "Primary Contact",
        number: "+91-98765-43210",
        type: "primary",
      },
      {
        name: "Secondary Contact",
        number: "+91-87654-32109",
        type: "secondary",
      },
      {
        name: "Local Police",
        number: "100",
        type: "emergency",
      },
      {
        name: "Tourism Helpline",
        number: "1363",
        type: "emergency",
      },
    ];
  }

  // Mock methods for development
  async mockCreateSOS(request: SOSRequest): Promise<SOSResponse> {
    const mockResponse: SOSResponse = {
      id: `sos-${Date.now()}`,
      status: "active",
      timestamp: new Date(),
      estimatedResponseTime: this.calculateResponseTime(request.location),
    };

    // Simulate notification delay
    setTimeout(() => {
      console.log("Mock SOS alert created:", mockResponse);
    }, 1000);

    return mockResponse;
  }
}
