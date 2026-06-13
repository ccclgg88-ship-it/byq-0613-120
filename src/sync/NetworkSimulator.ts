export type SimulatedNetworkConfig = {
  rtt: number;
  packetLoss: number;
  forceOffline: boolean;
};

type Listener = (connected: boolean) => void;

export class NetworkSimulator {
  private config: SimulatedNetworkConfig = {
    rtt: 50,
    packetLoss: 0,
    forceOffline: false,
  };

  private listeners: Set<Listener> = new Set();
  private online: boolean = true;

  getConfig(): SimulatedNetworkConfig {
    return { ...this.config };
  }

  setConfig(partial: Partial<SimulatedNetworkConfig>) {
    this.config = { ...this.config, ...partial };
  }

  setForceOffline(offline: boolean) {
    this.config.forceOffline = offline;
    this.online = !offline;
    this.listeners.forEach((l) => l(this.online));
  }

  isOnline(): boolean {
    return this.online && !this.config.forceOffline;
  }

  onConnectionChange(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async send<T>(fn: () => T): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.isOnline()) {
        reject(new Error('OFFLINE'));
        return;
      }

      const shouldDrop = Math.random() < this.config.packetLoss;
      const delay = this.config.rtt / 2 + Math.random() * (this.config.rtt / 2);

      setTimeout(() => {
        if (!this.isOnline()) {
          reject(new Error('OFFLINE'));
          return;
        }
        if (shouldDrop) {
          reject(new Error('PACKET_LOSS'));
          return;
        }
        try {
          resolve(fn());
        } catch (e) {
          reject(e);
        }
      }, delay);
    });
  }

  simulateDelay<T>(value: T): Promise<T> {
    return new Promise((resolve) => {
      const delay = this.config.rtt / 2;
      setTimeout(() => resolve(value), delay);
    });
  }

  measureRtt(): Promise<number> {
    const start = performance.now();
    return this.send(() => performance.now() - start).catch(() => -1);
  }
}

export const networkSimulator = new NetworkSimulator();
