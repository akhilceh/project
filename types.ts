
export enum EventType {
  VISIT = 'Visited Page',
  DOWNLOAD = 'Downloaded File',
  SEARCH = 'Search Query',
  COOKIE = 'Session/Cookie',
  SYSTEM = 'System Context',
  OBSERVATION = 'Live Observation',
  NETWORK = 'Network Packet',
}

export interface ResourcePoint {
  timestamp: Date;
  cpu: number;
  memory: number;
}

export interface BrowserEvent {
  id: string;
  timestamp: Date;
  type: EventType;
  details: string; 
  title: string; 
  domain: string;
  category?: 'Internet' | 'Local' | 'Devices' | 'System';
  metadata: {
    visitCount?: number;
    transitionType?: string;
    fileSize?: string;
    cookieName?: string;
    ipAddress?: string;
    userAgent?: string;
    location?: string;
    analystNote?: string;
    reputation?: string;
    sourceUrls?: string[];
    sourceIp?: string;
    destIp?: string;
    protocol?: string;
  };
}

export type ViewType = 'dashboard' | 'timeline' | 'table' | 'interactive' | 'live' | 'location' | 'network' | 'network-graph' | 'report';
