-- =============================================================
-- GoSafe Complete Schema Migration
-- Project: darzmuvgmekodqvysoug
-- Purpose: Single authoritative schema for a fresh Supabase project
-- Run via: Supabase Dashboard → SQL Editor
-- =============================================================

-- =========================================================
-- EXTENSIONS
-- =========================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =========================================================
-- UTILITY: updated_at auto-trigger
-- =========================================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================
-- TABLE: profiles  (extends auth.users)
-- =========================================================
CREATE TABLE public.profiles (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  full_name   TEXT        NOT NULL DEFAULT '',
  email       TEXT,
  phone_number TEXT       DEFAULT '',
  role        TEXT        NOT NULL DEFAULT 'tourist'
                          CHECK (role IN ('tourist', 'authority', 'admin')),
  organization TEXT       DEFAULT '',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Authorities can view all profiles"
  ON public.profiles FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- Auto-create profile on new auth.users row
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email, role, phone_number, organization)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'tourist'),
    COALESCE(NEW.raw_user_meta_data->>'phone_number', ''),
    COALESCE(NEW.raw_user_meta_data->>'organization', '')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- TABLE: digital_tourist_ids
-- =========================================================
CREATE TABLE public.digital_tourist_ids (
  id                      UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                 UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  tourist_name            TEXT        NOT NULL,
  email                   TEXT        NOT NULL DEFAULT '',
  phone_number            TEXT        NOT NULL DEFAULT '',
  nationality             TEXT        DEFAULT '',
  date_of_birth           DATE,
  gender                  TEXT        CHECK (gender IN ('male', 'female', 'other')),
  address                 TEXT        DEFAULT '',
  -- Identity document
  document_type           TEXT        CHECK (document_type IN ('aadhaar', 'passport', 'voter_id', 'driving_license')),
  document_number         TEXT        DEFAULT '',
  aadhaar_number          TEXT        UNIQUE,
  passport_number         TEXT,
  voter_id_number         TEXT,
  driving_license_number  TEXT,
  document_front_url      TEXT,
  document_back_url       TEXT,
  -- Blockchain
  blockchain_id           TEXT        UNIQUE NOT NULL,
  blockchain_hash         TEXT        UNIQUE NOT NULL,
  blockchain_type         TEXT        DEFAULT 'generated'
                                      CHECK (blockchain_type IN ('ethereum', 'polygon', 'binance', 'generated')),
  wallet_address          TEXT,
  backup_email            TEXT        DEFAULT '',
  security_pin_hash       TEXT        DEFAULT '',
  -- Trip
  trip_itinerary          TEXT        NOT NULL DEFAULT '',
  emergency_contacts      JSONB       NOT NULL DEFAULT '[]',
  -- Validity
  issued_at               TIMESTAMPTZ DEFAULT now(),
  valid_from              TIMESTAMPTZ DEFAULT now(),
  valid_to                TIMESTAMPTZ DEFAULT (now() + INTERVAL '1 year'),
  status                  TEXT        NOT NULL DEFAULT 'active'
                                      CHECK (status IN ('active', 'expired', 'revoked', 'pending_verification')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.digital_tourist_ids ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tourists can view own IDs"
  ON public.digital_tourist_ids FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create IDs"
  ON public.digital_tourist_ids FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Tourists can update own IDs"
  ON public.digital_tourist_ids FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Authorities can view all tourist IDs"
  ON public.digital_tourist_ids FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_digital_tourist_ids_updated_at
  BEFORE UPDATE ON public.digital_tourist_ids
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_dti_user_id       ON public.digital_tourist_ids(user_id);
CREATE INDEX idx_dti_status        ON public.digital_tourist_ids(status);
CREATE INDEX idx_dti_aadhaar       ON public.digital_tourist_ids(aadhaar_number);
CREATE INDEX idx_dti_blockchain_id ON public.digital_tourist_ids(blockchain_id);

-- =========================================================
-- TABLE: sos_alerts
-- =========================================================
CREATE TABLE public.sos_alerts (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id            UUID        REFERENCES public.digital_tourist_ids(id) ON DELETE SET NULL,
  user_id               UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  latitude              DECIMAL(10,8) NOT NULL,
  longitude             DECIMAL(11,8) NOT NULL,
  address               TEXT,
  alert_type            TEXT        NOT NULL
                                    CHECK (alert_type IN ('panic', 'medical', 'security', 'other')),
  status                TEXT        NOT NULL DEFAULT 'active'
                                    CHECK (status IN ('active', 'responded', 'resolved')),
  message               TEXT,
  blockchain_hash       TEXT        UNIQUE NOT NULL,
  assigned_responder_id UUID        REFERENCES auth.users(id),
  response_notes        TEXT,
  resolved_at           TIMESTAMPTZ,
  timestamp             TIMESTAMPTZ DEFAULT now(),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can create SOS alerts"
  ON public.sos_alerts FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Tourists can view and update own alerts"
  ON public.sos_alerts FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Authorities can view all SOS alerts"
  ON public.sos_alerts FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE POLICY "Authorities can respond to SOS alerts"
  ON public.sos_alerts FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_sos_alerts_updated_at
  BEFORE UPDATE ON public.sos_alerts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_sos_alerts_tourist_id  ON public.sos_alerts(tourist_id);
CREATE INDEX idx_sos_alerts_user_id     ON public.sos_alerts(user_id);
CREATE INDEX idx_sos_alerts_status      ON public.sos_alerts(status);
CREATE INDEX idx_sos_alerts_created_at  ON public.sos_alerts(created_at DESC);

ALTER TABLE public.sos_alerts REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_alerts;

-- =========================================================
-- TABLE: tourist_locations
-- =========================================================
CREATE TABLE public.tourist_locations (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id      UUID          REFERENCES public.digital_tourist_ids(id) ON DELETE CASCADE,
  user_id         UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  latitude        DECIMAL(10,8) NOT NULL,
  longitude       DECIMAL(11,8) NOT NULL,
  accuracy_meters INTEGER,
  speed_kmh       DECIMAL(5,2),
  heading         DECIMAL(5,2),
  altitude_meters DECIMAL(7,2),
  battery_level   INTEGER       CHECK (battery_level >= 0 AND battery_level <= 100),
  network_type    TEXT,
  timestamp       TIMESTAMPTZ   DEFAULT now(),
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

ALTER TABLE public.tourist_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tourists can insert own locations"
  ON public.tourist_locations FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Tourists can view own locations"
  ON public.tourist_locations FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Authorities can view all locations"
  ON public.tourist_locations FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE INDEX idx_tourist_locations_tourist_id ON public.tourist_locations(tourist_id);
CREATE INDEX idx_tourist_locations_user_id    ON public.tourist_locations(user_id);
CREATE INDEX idx_tourist_locations_timestamp  ON public.tourist_locations(timestamp DESC);

ALTER TABLE public.tourist_locations REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tourist_locations;

-- =========================================================
-- TABLE: geo_fences
-- =========================================================
CREATE TABLE public.geo_fences (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT        NOT NULL,
  description     TEXT,
  type            TEXT        NOT NULL
                              CHECK (type IN ('safe', 'restricted', 'danger', 'tourist_zone')),
  coordinates     JSONB       NOT NULL DEFAULT '[]',
  polygon_geojson JSONB,
  active          BOOLEAN     NOT NULL DEFAULT true,
  created_by      UUID        REFERENCES auth.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.geo_fences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active geofences"
  ON public.geo_fences FOR SELECT USING (active = true);

CREATE POLICY "Authorities can manage geofences"
  ON public.geo_fences FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_geo_fences_updated_at
  BEFORE UPDATE ON public.geo_fences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_geo_fences_active ON public.geo_fences(active);
CREATE INDEX idx_geo_fences_type   ON public.geo_fences(type);

-- Seed demo geofences
INSERT INTO public.geo_fences (name, description, type, coordinates, polygon_geojson, active) VALUES
(
  'Dangerous Riverbank Area',
  'High-risk area near the river with strong currents. Tourist fatalities reported.',
  'danger',
  '[{"lat":28.6100,"lng":77.2020},{"lat":28.6100,"lng":77.2040},{"lat":28.6120,"lng":77.2040},{"lat":28.6120,"lng":77.2020}]',
  '{"type":"Polygon","coordinates":[[[77.2020,28.6100],[77.2040,28.6100],[77.2040,28.6120],[77.2020,28.6120],[77.2020,28.6100]]]}',
  true
),
(
  'Sacred Heritage Site',
  'Protected cultural heritage zone with restricted photography and access.',
  'restricted',
  '[{"lat":28.6140,"lng":77.2080},{"lat":28.6140,"lng":77.2100},{"lat":28.6160,"lng":77.2100},{"lat":28.6160,"lng":77.2080}]',
  '{"type":"Polygon","coordinates":[[[77.2080,28.6140],[77.2100,28.6140],[77.2100,28.6160],[77.2080,28.6160],[77.2080,28.6140]]]}',
  true
),
(
  'Tourist Viewpoint Zone',
  'Safe designated tourist area with scenic views and security patrol.',
  'tourist_zone',
  '[{"lat":28.6180,"lng":77.2060},{"lat":28.6180,"lng":77.2090},{"lat":28.6200,"lng":77.2090},{"lat":28.6200,"lng":77.2060}]',
  '{"type":"Polygon","coordinates":[[[77.2060,28.6180],[77.2090,28.6180],[77.2090,28.6200],[77.2060,28.6200],[77.2060,28.6180]]]}',
  true
),
(
  'City Centre Safe Zone',
  'Well-lit, patrolled safe zone in the city centre.',
  'safe',
  '[{"lat":28.6220,"lng":77.2100},{"lat":28.6220,"lng":77.2140},{"lat":28.6250,"lng":77.2140},{"lat":28.6250,"lng":77.2100}]',
  '{"type":"Polygon","coordinates":[[[77.2100,28.6220],[77.2140,28.6220],[77.2140,28.6250],[77.2100,28.6250],[77.2100,28.6220]]]}',
  true
);

-- =========================================================
-- TABLE: anomalies
-- =========================================================
CREATE TABLE public.anomalies (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id        UUID        REFERENCES public.digital_tourist_ids(id) ON DELETE CASCADE,
  user_id           UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  anomaly_type      TEXT        NOT NULL
                                CHECK (anomaly_type IN
                                  ('sudden_drop_off','prolonged_inactivity',
                                   'route_deviation','silent_distress','risk_zone_entry')),
  severity_score    INTEGER     NOT NULL CHECK (severity_score >= 0 AND severity_score <= 100),
  severity_level    TEXT        NOT NULL
                                CHECK (severity_level IN ('low','medium','high','critical')),
  location_lat      DECIMAL(10,8),
  location_lng      DECIMAL(11,8),
  details           JSONB       NOT NULL DEFAULT '{}',
  status            TEXT        NOT NULL DEFAULT 'detected'
                                CHECK (status IN ('detected','investigating','resolved','false_positive')),
  notified_contacts BOOLEAN     NOT NULL DEFAULT false,
  escalated_to_sos  BOOLEAN     NOT NULL DEFAULT false,
  assigned_officer_id UUID      REFERENCES auth.users(id),
  timestamp         TIMESTAMPTZ DEFAULT now(),
  resolved_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.anomalies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tourists can view own anomalies"
  ON public.anomalies FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create anomalies"
  ON public.anomalies FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authorities can manage all anomalies"
  ON public.anomalies FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_anomalies_updated_at
  BEFORE UPDATE ON public.anomalies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_anomalies_tourist_id ON public.anomalies(tourist_id);
CREATE INDEX idx_anomalies_status     ON public.anomalies(status);
CREATE INDEX idx_anomalies_severity   ON public.anomalies(severity_level);

ALTER TABLE public.anomalies REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.anomalies;

-- =========================================================
-- TABLE: routes
-- =========================================================
CREATE TABLE public.routes (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id        UUID        REFERENCES public.digital_tourist_ids(id) ON DELETE CASCADE,
  user_id           UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  route_name        TEXT        NOT NULL,
  planned_waypoints JSONB       NOT NULL DEFAULT '[]',
  start_date        TIMESTAMPTZ NOT NULL,
  end_date          TIMESTAMPTZ NOT NULL,
  status            TEXT        NOT NULL DEFAULT 'planned'
                                CHECK (status IN ('planned','active','completed','cancelled')),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tourists can manage own routes"
  ON public.routes FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Authorities can view all routes"
  ON public.routes FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_routes_updated_at
  BEFORE UPDATE ON public.routes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_routes_tourist_id ON public.routes(tourist_id);
CREATE INDEX idx_routes_status     ON public.routes(status);

-- =========================================================
-- TABLE: missing_persons
-- =========================================================
CREATE TABLE public.missing_persons (
  id                   UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id           UUID        NOT NULL REFERENCES public.digital_tourist_ids(id) ON DELETE RESTRICT,
  reported_by_user_id  UUID        NOT NULL REFERENCES auth.users(id),
  case_number          TEXT        NOT NULL UNIQUE,
  status               TEXT        NOT NULL DEFAULT 'active'
                                   CHECK (status IN ('active','investigating','found','closed')),
  last_known_location  JSONB       NOT NULL DEFAULT '{}',
  last_contact_time    TIMESTAMPTZ NOT NULL,
  missing_since        TIMESTAMPTZ NOT NULL,
  description          TEXT,
  circumstances        TEXT,
  physical_description TEXT,
  clothing_description TEXT,
  personal_belongings  TEXT,
  emergency_contacts   JSONB       NOT NULL DEFAULT '[]',
  assigned_officer_id  UUID        REFERENCES auth.users(id),
  priority_level       TEXT        NOT NULL DEFAULT 'medium'
                                   CHECK (priority_level IN ('low','medium','high','critical')),
  efir_generated       BOOLEAN     NOT NULL DEFAULT false,
  efir_number          TEXT,
  efir_data            JSONB,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.missing_persons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorities can view missing persons"
  ON public.missing_persons FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE POLICY "Authorities can create missing person cases"
  ON public.missing_persons FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE POLICY "Authorities can update missing person cases"
  ON public.missing_persons FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_missing_persons_updated_at
  BEFORE UPDATE ON public.missing_persons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_missing_persons_status     ON public.missing_persons(status);
CREATE INDEX idx_missing_persons_tourist_id ON public.missing_persons(tourist_id);

ALTER TABLE public.missing_persons REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.missing_persons;

-- =========================================================
-- TABLE: case_updates
-- =========================================================
CREATE TABLE public.case_updates (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  missing_person_case_id UUID       NOT NULL REFERENCES public.missing_persons(id) ON DELETE CASCADE,
  updated_by_user_id    UUID        NOT NULL REFERENCES auth.users(id),
  update_type           TEXT        NOT NULL
                                    CHECK (update_type IN
                                      ('investigation','sighting','evidence','contact','status_change')),
  title                 TEXT        NOT NULL,
  description           TEXT        NOT NULL,
  location              JSONB,
  evidence_files        JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.case_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorities can view case updates"
  ON public.case_updates FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE POLICY "Authorities can create case updates"
  ON public.case_updates FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE INDEX idx_case_updates_case_id ON public.case_updates(missing_person_case_id);

ALTER TABLE public.case_updates REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.case_updates;

-- =========================================================
-- TABLE: tourist_clusters  (heat-map aggregation)
-- =========================================================
CREATE TABLE public.tourist_clusters (
  id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  area_name     TEXT          NOT NULL,
  center_lat    DECIMAL(10,8) NOT NULL,
  center_lng    DECIMAL(11,8) NOT NULL,
  radius_meters INTEGER       NOT NULL DEFAULT 1000,
  tourist_count INTEGER       NOT NULL DEFAULT 0,
  risk_level    TEXT          NOT NULL DEFAULT 'low'
                              CHECK (risk_level IN ('low','medium','high','critical')),
  cluster_date  DATE          NOT NULL DEFAULT CURRENT_DATE,
  hourly_data   JSONB         NOT NULL DEFAULT '{}',
  last_updated  TIMESTAMPTZ   NOT NULL DEFAULT now(),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now()
);

ALTER TABLE public.tourist_clusters ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authorities can view clusters"
  ON public.tourist_clusters FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE POLICY "Authenticated users can manage clusters"
  ON public.tourist_clusters FOR ALL USING (auth.uid() IS NOT NULL);

CREATE INDEX idx_tourist_clusters_date ON public.tourist_clusters(cluster_date);

-- =========================================================
-- TABLE: risk_zones
-- =========================================================
CREATE TABLE public.risk_zones (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name                TEXT        NOT NULL,
  coordinates         JSONB       NOT NULL DEFAULT '[]',
  risk_level          TEXT        NOT NULL
                                  CHECK (risk_level IN ('low','medium','high','critical')),
  risk_factors        JSONB       NOT NULL DEFAULT '[]',
  incident_count      INTEGER     NOT NULL DEFAULT 0,
  last_incident_date  TIMESTAMPTZ,
  recommendations     TEXT,
  active              BOOLEAN     NOT NULL DEFAULT true,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.risk_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active risk zones"
  ON public.risk_zones FOR SELECT USING (active = true);

CREATE POLICY "Authorities can manage risk zones"
  ON public.risk_zones FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid()
        AND p.role IN ('authority', 'admin')
    )
  );

CREATE TRIGGER trg_risk_zones_updated_at
  BEFORE UPDATE ON public.risk_zones
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_risk_zones_active ON public.risk_zones(active);
CREATE INDEX idx_risk_zones_level  ON public.risk_zones(risk_level);

-- Seed demo risk zones
INSERT INTO public.risk_zones (name, coordinates, risk_level, risk_factors, recommendations, active) VALUES
(
  'Old City Flooding Zone',
  '[{"lat":28.6500,"lng":77.2300},{"lat":28.6500,"lng":77.2400},{"lat":28.6550,"lng":77.2350}]',
  'high',
  '["Flash flooding during monsoons","Poor drainage","Slippery surfaces"]',
  'Avoid during heavy rainfall. Use elevated routes.',
  true
),
(
  'Mountain Trail Section B',
  '[{"lat":28.6600,"lng":77.2500},{"lat":28.6600,"lng":77.2600},{"lat":28.6650,"lng":77.2550}]',
  'medium',
  '["Steep terrain","Loose rocks","Limited mobile signal"]',
  'Only attempt with a local guide. Carry emergency kit.',
  true
);

-- =========================================================
-- TABLE: ai_chat_sessions
-- =========================================================
CREATE TABLE public.ai_chat_sessions (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    TEXT        NOT NULL UNIQUE,
  user_id       UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  user_role     TEXT        NOT NULL DEFAULT 'tourist'
                            CHECK (user_role IN ('tourist','authority','admin','guest')),
  language_code TEXT        NOT NULL DEFAULT 'en',
  metadata      JSONB       NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_chat_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access own chat sessions"
  ON public.ai_chat_sessions FOR ALL USING (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Admins can view all chat sessions"
  ON public.ai_chat_sessions FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE TRIGGER trg_ai_chat_sessions_updated_at
  BEFORE UPDATE ON public.ai_chat_sessions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_ai_chat_sessions_user_id   ON public.ai_chat_sessions(user_id);
CREATE INDEX idx_ai_chat_sessions_session   ON public.ai_chat_sessions(session_id);

ALTER TABLE public.ai_chat_sessions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_chat_sessions;

-- =========================================================
-- TABLE: ai_chat_messages
-- =========================================================
CREATE TABLE public.ai_chat_messages (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id      UUID        NOT NULL REFERENCES public.ai_chat_sessions(id) ON DELETE CASCADE,
  message_type    TEXT        NOT NULL CHECK (message_type IN ('user','assistant')),
  content         TEXT        NOT NULL,
  response_time_ms INTEGER,
  metadata        JSONB       NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access messages from own sessions"
  ON public.ai_chat_messages FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.ai_chat_sessions s
      WHERE s.id = session_id
        AND (s.user_id = auth.uid() OR s.user_id IS NULL)
    )
  );

CREATE POLICY "Admins can view all messages"
  ON public.ai_chat_messages FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = auth.uid() AND p.role = 'admin'
    )
  );

CREATE INDEX idx_ai_chat_messages_session_id ON public.ai_chat_messages(session_id);
CREATE INDEX idx_ai_chat_messages_created_at ON public.ai_chat_messages(created_at DESC);

ALTER TABLE public.ai_chat_messages REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.ai_chat_messages;

-- =========================================================
-- DATABASE FUNCTIONS
-- =========================================================

-- Generate blockchain hash (matches edge function call signature: { data: ... })
CREATE OR REPLACE FUNCTION public.generate_blockchain_hash(data JSONB)
RETURNS TEXT AS $$
BEGIN
  RETURN encode(
    digest(data::TEXT || now()::TEXT || random()::TEXT, 'sha256'),
    'hex'
  );
END;
$$ LANGUAGE plpgsql;

-- Generate sequential case number  e.g. MP2026-000001
CREATE OR REPLACE FUNCTION public.generate_case_number()
RETURNS TEXT AS $$
DECLARE
  yr        TEXT;
  seq_num   INTEGER;
  case_num  TEXT;
BEGIN
  yr := EXTRACT(YEAR FROM CURRENT_DATE)::TEXT;
  SELECT COALESCE(
    MAX(CAST(
      SUBSTRING(case_number FROM 'MP' || yr || '-(\d+)')
    AS INTEGER)),
    0
  ) + 1
  INTO seq_num
  FROM public.missing_persons
  WHERE case_number LIKE 'MP' || yr || '-%';

  case_num := 'MP' || yr || '-' || LPAD(seq_num::TEXT, 6, '0');
  RETURN case_num;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Generate E-FIR document data
CREATE OR REPLACE FUNCTION public.generate_efir_data(missing_person_id UUID)
RETURNS JSONB AS $$
DECLARE
  mp  public.missing_persons%ROWTYPE;
  tid public.digital_tourist_ids%ROWTYPE;
BEGIN
  SELECT * INTO mp  FROM public.missing_persons    WHERE id = missing_person_id;
  SELECT * INTO tid FROM public.digital_tourist_ids WHERE id = mp.tourist_id;

  RETURN jsonb_build_object(
    'case_number',           mp.case_number,
    'efir_number',           'EFIR-' || mp.case_number,
    'registration_date',     CURRENT_DATE,
    'missing_person_details', jsonb_build_object(
      'name',                 tid.tourist_name,
      'nationality',          tid.nationality,
      'aadhaar_number',       tid.aadhaar_number,
      'passport_number',      tid.passport_number,
      'physical_description', mp.physical_description,
      'clothing_description', mp.clothing_description,
      'personal_belongings',  mp.personal_belongings
    ),
    'incident_details', jsonb_build_object(
      'missing_since',        mp.missing_since,
      'last_contact_time',    mp.last_contact_time,
      'last_known_location',  mp.last_known_location,
      'circumstances',        mp.circumstances,
      'description',          mp.description
    ),
    'investigation_details', jsonb_build_object(
      'priority_level',       mp.priority_level,
      'status',               mp.status,
      'assigned_officer_id',  mp.assigned_officer_id
    ),
    'emergency_contacts',    mp.emergency_contacts,
    'generated_at',          now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get or create a chat session (called by ai-chat edge function)
CREATE OR REPLACE FUNCTION public.get_or_create_chat_session(
  p_user_id     UUID,
  p_user_role   TEXT,
  p_language_code TEXT DEFAULT 'en',
  p_metadata    JSONB DEFAULT '{}'
)
RETURNS TABLE(session_id TEXT, id UUID)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id   TEXT;
  v_session_uuid UUID;
BEGIN
  SELECT s.session_id, s.id
  INTO v_session_id, v_session_uuid
  FROM public.ai_chat_sessions s
  WHERE s.user_id = p_user_id
    AND s.user_role = p_user_role
    AND s.created_at > (now() - interval '24 hours')
  ORDER BY s.created_at DESC
  LIMIT 1;

  IF v_session_id IS NULL THEN
    v_session_id := 'session_'
      || extract(epoch from now())::bigint
      || '_'
      || substr(gen_random_uuid()::text, 1, 8);

    INSERT INTO public.ai_chat_sessions (session_id, user_id, user_role, language_code, metadata)
    VALUES (v_session_id, p_user_id, p_user_role, p_language_code, p_metadata)
    RETURNING ai_chat_sessions.id INTO v_session_uuid;
  END IF;

  RETURN QUERY SELECT v_session_id, v_session_uuid;
END;
$$;

-- Rebuild tourist clusters for today (call via cron or manually)
CREATE OR REPLACE FUNCTION public.update_tourist_clusters()
RETURNS VOID AS $$
BEGIN
  DELETE FROM public.tourist_clusters WHERE cluster_date = CURRENT_DATE;

  INSERT INTO public.tourist_clusters
    (area_name, center_lat, center_lng, radius_meters, tourist_count, cluster_date, hourly_data)
  SELECT
    'Cluster-' || ROW_NUMBER() OVER (ORDER BY COUNT(*) DESC),
    AVG(latitude),
    AVG(longitude),
    500,
    COUNT(*),
    CURRENT_DATE,
    jsonb_build_object(EXTRACT(HOUR FROM now())::TEXT, COUNT(*))
  FROM public.tourist_locations
  WHERE timestamp >= CURRENT_DATE::TIMESTAMPTZ
  GROUP BY
    ROUND(latitude::NUMERIC, 2),
    ROUND(longitude::NUMERIC, 2)
  HAVING COUNT(*) >= 2;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =========================================================
-- STORAGE BUCKETS
-- =========================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('documents', 'documents', false, 10485760,
   ARRAY['image/jpeg','image/png','image/webp','application/pdf']),
  ('avatars',   'avatars',   true,   2097152,
   ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS
CREATE POLICY "Authenticated users can upload documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can view documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete own documents"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'documents' AND auth.uid()::TEXT = (storage.foldername(name))[1]);

CREATE POLICY "Authenticated users can upload avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid() IS NOT NULL);

CREATE POLICY "Public can view avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

-- =========================================================
-- REALTIME: remaining tables
-- =========================================================
ALTER TABLE public.profiles             REPLICA IDENTITY FULL;
ALTER TABLE public.digital_tourist_ids  REPLICA IDENTITY FULL;
ALTER TABLE public.routes               REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.digital_tourist_ids;
ALTER PUBLICATION supabase_realtime ADD TABLE public.routes;
