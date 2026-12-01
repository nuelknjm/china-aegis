// src/store/useTelemetryStore.ts
import { create } from 'zustand';
import { wsUrl } from '../lib/api';

export interface DiagnosticInfo {
  oem_part?: string;
  failure_mode?: string;
  mitigation_steps?: string[];
}

export interface TelemetryData {
  engine_rpm?: number;
  hydraulic_pressure?: number;
  vibration_rms?: number;
  temperature?: number;
  workload_stress_pct?: number;
  health_score?: number;
  fault_detected?: boolean;
  diagnostic?: DiagnosticInfo;
  timestamp?: number;
  telemetry?: {
    rpm?: number;
    hydraulic_press?: number;
    vibration_rms?: number;
    temperature?: number;
  };
}

interface TelemetryStore {
  data: TelemetryData | null;
  isConnected: boolean;
  connect: () => void;
}

export const useTelemetryStore = create<TelemetryStore>((set) => {
  let socket: WebSocket | null = null;
  let retry = 0;

  const open = () => {
    socket = new WebSocket(wsUrl('/ws/telemetry'));

    socket.onopen = () => {
      retry = 0;
      set({ isConnected: true });
    };

    socket.onmessage = (event) => {
      try {
        set({ data: JSON.parse(event.data) });
      } catch (err) {
        console.error('Failed to parse telemetry JSON', err);
      }
    };

    socket.onclose = (event) => {
      set({ isConnected: false });
      socket = null;
      // Reconnect: immediately on server restart (1012), otherwise with capped backoff.
      const delay = event.code === 1012 ? 0 : Math.min(1000 * 2 ** retry++, 15000);
      setTimeout(open, delay);
    };
  };

  return {
    data: null,
    isConnected: false,
    connect: () => {
      if (!socket) open();
    },
  };
});
