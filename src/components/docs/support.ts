// Support matrix loaded from vendored data/support/2.0.0/SUPPORT.json (from upstream control/SUPPORT.json).
export type SupportOption = { name: string; kind: 'int' | 'size' | 'text' };

export type PostgresSupport = {
  store_calls: 'in_process' | 'worker';
  sandbox: boolean;
  reason: string | null;
};

export type PlatformSupport = {
  platform: 'host' | 'docker' | 'apple-container' | 'lima';
  how: 'built_in' | 'created';
  backend: 'process' | 'namespaces' | null;
  kernel: 'nfs' | 'fuse' | null;
  sqlite: 'in_process' | 'worker' | null;
  postgresql: PostgresSupport;
  options: SupportOption[];
  description: string;
};

export type HostSupport = {
  host: 'macos' | 'linux' | 'windows';
  platforms: PlatformSupport[];
};

export type SupportMatrix = {
  generated_from: string;
  hosts: HostSupport[];
};

export type SupportRow = {
  host: HostSupport['host'];
  hostLabel: string;
  platform: PlatformSupport['platform'];
  how: PlatformSupport['how'];
  backend: PlatformSupport['backend'];
  kernel: PlatformSupport['kernel'];
  sqlite: PlatformSupport['sqlite'];
  postgresql: PostgresSupport;
  options: SupportOption[];
  description: string;
};

const files = import.meta.glob<SupportMatrix>('/data/support/2.0.0/SUPPORT.json', {
  eager: true,
  import: 'default',
});

const matrix = files['/data/support/2.0.0/SUPPORT.json'];
if (!matrix) throw new Error('support.ts: /data/support/2.0.0/SUPPORT.json is missing');

const HOST_LABELS: Record<HostSupport['host'], string> = {
  macos: 'macOS',
  linux: 'Linux',
  windows: 'Windows',
};

export const SUPPORT_MATRIX = matrix;

/** Flatten SUPPORT.json into host × platform rows for table rendering. */
export function supportRows(): SupportRow[] {
  return matrix.hosts.flatMap((h) =>
    h.platforms.map((p) => ({
      host: h.host,
      hostLabel: HOST_LABELS[h.host],
      platform: p.platform,
      how: p.how,
      backend: p.backend,
      kernel: p.kernel,
      sqlite: p.sqlite,
      postgresql: p.postgresql,
      options: p.options,
      description: p.description,
    })),
  );
}
