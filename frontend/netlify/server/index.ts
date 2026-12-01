// Production API for the Aegis-HANYUN cockpit.
// Ports the mock endpoints from backend/main.py (FastAPI) so the deployed site works without a separate backend.
import { upgradeWebSocket, onShutdown, getWebSockets } from "@netlify/server";
import type { Config } from "@netlify/server";

const INCIDENTS = [
  {
    id: "INC-001",
    timestamp: "2026-09-18T10:30:00Z",
    equipment_id: "EXCAVATOR-CAT320",
    title: "Overheating Hydraulic System",
    severity: "CRITICAL",
    root_cause: "Hydraulic Main Relief Valve Leakage & High Temp",
    oem_part: "CAT-9X3200-VALVE",
    confidence_score: 0.95,
  },
  {
    id: "INC-002",
    timestamp: "2026-09-18T11:15:00Z",
    equipment_id: "DUMPTRUCK-KOM730",
    title: "Abnormal Engine Vibration",
    severity: "HIGH",
    root_cause: "Fuel Injector Cylinder #3 Misfire",
    oem_part: "KOM-6250-INJECTOR",
    confidence_score: 0.88,
  },
  {
    id: "INC-003",
    timestamp: "2026-09-18T12:00:00Z",
    equipment_id: "BULLDOZER-CAT-D8T",
    title: "Track Tension Drop Warning",
    severity: "MEDIUM",
    root_cause: "Grease Adjuster Seal Wear",
    oem_part: "CAT-211-7890-SEAL",
    confidence_score: 0.81,
  },
  {
    id: "INC-004",
    timestamp: "2026-09-18T12:10:00Z",
    equipment_id: "LOADER-VOLVO-L250",
    title: "Minor Transmission Slip",
    severity: "LOW",
    root_cause: "Low Transmission Fluid Pressure",
    oem_part: "VOL-1108-FLUID-KIT",
    confidence_score: 0.76,
  },
];

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

function telemetrySample() {
  return {
    engine_rpm: randInt(1500, 2200),
    hydraulic_pressure: randInt(180, 250),
    vibration_rms: Math.round((0.8 + Math.random() * 3.4) * 100) / 100,
    temperature: randInt(75, 105),
    workload_stress_pct: randInt(65, 92),
    health_score: randInt(85, 100),
    fault_detected: Math.random() < 0.25,
    timestamp: Date.now(),
    diagnostic: {
      oem_part: "CAT-9X3200-VALVE",
      failure_mode: "Hydraulic Main Relief Valve Leakage & High Temp",
      mitigation_steps: [
        "Inspect main relief valve line pressure",
        "Check hydraulic oil filter for metallic debris",
        "Recalibrate pressure regulator valve",
      ],
    },
  };
}

onShutdown(async ({ drained }) => {
  // Tell clients to reconnect immediately to a fresh instance.
  for (const s of getWebSockets()) s.close(1012, "Server restarting");
  await drained;
});

export default async (req: Request) => {
  const { pathname } = new URL(req.url);

  if (pathname === "/ws/telemetry") {
    if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Connect with a WebSocket client", { status: 426 });
    }
    const { socket, response } = upgradeWebSocket(req, { idleTimeout: 30 });
    let timer: ReturnType<typeof setInterval> | undefined;
    const send = () => {
      if (socket.readyState === 1) socket.send(JSON.stringify(telemetrySample()));
    };
    const start = () => {
      if (timer) return;
      send();
      timer = setInterval(send, 1000);
    };
    if (socket.readyState === 1) start();
    else socket.onopen = start;
    socket.onclose = () => clearInterval(timer);
    socket.onerror = () => clearInterval(timer);
    return response;
  }

  if (pathname === "/api/incidents" && req.method === "GET") {
    return Response.json(INCIDENTS, { headers: { "Cache-Control": "no-store" } });
  }

  if (pathname === "/api/health") {
    return Response.json({ status: "ok" });
  }

  return Response.json({ detail: "Not Found" }, { status: 404 });
};

export const config: Config = {
  path: ["/api/*", "/ws/*"],
};
