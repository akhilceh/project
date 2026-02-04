
import { BrowserEvent, EventType, ResourcePoint } from '../types';

export const parseBrowserArtifacts = (files: FileList): Promise<{events: BrowserEvent[], resources: ResourcePoint[]}> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Array.from(files).some(f => f.name.includes('invalid'))) {
          reject(new Error("Invalid artifact file detected."));
          return;
      }

      const events = generateMockData();
      const resources = generateResourceData();
      resolve({ events, resources });
    }, 1500);
  });
};

const generateResourceData = (): ResourcePoint[] => {
  const points: ResourcePoint[] = [];
  const now = new Date();
  for (let i = 0; i < 60; i++) {
    points.push({
      timestamp: new Date(now.getTime() - (60 - i) * 10000),
      cpu: 20 + Math.random() * 40 + (i > 30 && i < 45 ? 30 : 0),
      memory: 40 + Math.random() * 20,
    });
  }
  return points;
};

const generateMockData = (): BrowserEvent[] => {
  const now = new Date();
  const events: BrowserEvent[] = [];
  const domains = ['google.com', 'github.com', 'stackoverflow.com', 'reactjs.org', 'dns.google', '192.168.1.1'];
  const protocols = ['TCP', 'UDP', 'HTTP', 'HTTPS', 'TLSv1.3', 'QUIC', 'DNS'];

  for (let i = 0; i < 60; i++) {
    const timestamp = new Date(now.getTime() - i * 15 * 60 * 1000 * Math.random());
    const eventTypeKey = Object.keys(EventType)[Math.floor(Math.random() * Object.keys(EventType).length)] as keyof typeof EventType;
    const type = EventType[eventTypeKey];
    const domain = domains[Math.floor(Math.random() * domains.length)];
    let details = '';
    let title = '';
    let category: BrowserEvent['category'] = 'Internet';
    let metadata: BrowserEvent['metadata'] = {};

    if (domain.startsWith('192') || domain.includes('local')) category = 'Local';
    if (domain.includes('google') || domain.includes('react')) category = 'Internet';

    switch (type) {
      case EventType.VISIT:
        title = `Session on ${domain}`;
        details = `https://${domain}/path/to/resource`;
        category = 'Internet';
        // Add random location to some visits
        if (Math.random() > 0.7) {
            metadata.location = `${(34 + Math.random() * 10).toFixed(4)}, ${( -118 + Math.random() * 10).toFixed(4)}`;
        }
        break;
      case EventType.SYSTEM:
        title = 'System Process Start';
        details = 'Analysis of local registry hives';
        category = 'System';
        metadata.ipAddress = '127.0.0.1';
        break;
      case EventType.NETWORK:
        const protocol = protocols[Math.floor(Math.random() * protocols.length)];
        title = 'Network Packet Ingress';
        const srcIp = `10.1.10.${100 + Math.floor(Math.random() * 50)}`;
        const destIp = `192.168.1.${2 + Math.floor(Math.random() * 20)}`;
        details = `${protocol} stream initiated from ${srcIp} to target.`;
        category = 'Devices';
        metadata = {
          sourceIp: srcIp,
          destIp: destIp,
          protocol: protocol
        };
        // Add geolocation to some external-looking IPs
        if (Math.random() > 0.5) {
            metadata.location = `${(40 + Math.random() * 5).toFixed(4)}, ${( -74 + Math.random() * 5).toFixed(4)}`;
        }
        break;
      default:
        title = `Event ${i}`;
        details = `Metadata chunk ${i}`;
    }

    events.push({
      id: `evt_${timestamp.getTime()}_${i}`,
      timestamp,
      type,
      details,
      title,
      domain,
      category,
      metadata,
    });
  }
  return events;
};
