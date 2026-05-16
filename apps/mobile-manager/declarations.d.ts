// Type declarations for modules without bundled types.

declare module 'phoenix' {
  export class Socket {
    constructor(endPoint: string, opts?: { params?: Record<string, string> });
    connect(): void;
    disconnect(): void;
    channel(topic: string, params?: Record<string, unknown>): Channel;
  }

  export interface Channel {
    join(): Push;
    leave(): Push;
    on(event: string, callback: (payload: any) => void): number;
    push(event: string, payload?: unknown): Push;
  }

  export interface Push {
    receive(status: string, callback: (response: unknown) => void): Push;
  }
}
