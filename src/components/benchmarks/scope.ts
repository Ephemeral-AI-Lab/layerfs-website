// What the #365 suites compare against, and the limits LayerFS keeps on purpose. Each
// limit names the LayerFS source that decides it (core/crates/...), so a "LayerFS-only"
// result can be read as outside the stored format rather than as a broken operation.
// The reference arm is the Sandbox's own overlayfs: the kernel's in-memory path, a
// ceiling for the host rather than a peer.

export interface DesignLimit {
  id: 'nodes' | 'modes' | 'times' | 'absent' | 'rename' | 'links' | 'owner';
  name: string;
  does: string; // what LayerFS does
  why: string;
  source: string;
}

export const LIMITS: DesignLimit[] = [
  { id: 'nodes', name: 'Three node types', does: 'Regular files, directories and symlinks. FIFO, socket and device nodes are refused (EPERM).', why: 'The canonical format has regular files, directories and symlinks only.', source: 'layerfs-fuse/src/operations/unsupported.rs' },
  { id: 'modes', name: 'Portable mode bits', does: '0o777 on files, 0o1777 on directories. Set-id bits, and sticky on files, are refused; the mount is nosuid.', why: 'Only portable mode values are stored, so a Commit restores the same bits on any host.', source: 'layerfs-content/src/filesystem/attributes/portable.rs' },
  { id: 'times', name: 'One stored time', does: 'mtime is stored; atime, ctime and birth time are reported as it. The mount is noatime.', why: 'mtime is the only time in the portable metadata; reads never write it.', source: 'layerfs-fuse/src/attributes.rs' },
  { id: 'absent', name: 'A narrow FUSE surface', does: 'No extended attributes, fallocate, ioctl, copy_file_range, locks or lseek; the kernel falls back or returns EOPNOTSUPP.', why: 'Left unimplemented on purpose: no FUSE capability for them is requested.', source: 'layerfs-fuse/src/operations/unsupported.rs' },
  { id: 'rename', name: 'Plain renames', does: 'rename and RENAME_NOREPLACE. RENAME_EXCHANGE and whiteouts are refused (EINVAL).', why: 'Exchange and whiteout renames are not implemented.', source: 'layerfs-fuse/src/operations/unsupported.rs' },
  { id: 'links', name: 'File hard links', does: 'Hard links to regular files. Links to a directory or a symlink are refused (EPERM).', why: 'Such a link is not representable in the canonical tree.', source: 'layerfs-workspace/src/operations/types.rs' },
  { id: 'owner', name: 'One owner', does: 'Every inode belongs to the runtime identity; chown to anyone else is refused.', why: 'Ownership is the runtime’s configured identity and is not stored.', source: 'layerfs-fuse/src/operations/unsupported.rs' },
];

export const limit = (id: DesignLimit['id']) => LIMITS.find((l) => l.id === id)!;

/** The reference arm, named for what it is. */
export const REFERENCE = 'Kernel overlayfs';
export const REFERENCE_LONG = "the Sandbox's own overlayfs /tmp: the kernel's in-memory path, no FUSE";

/** The FUSE baseline arm: what it is and how it ran. */
export const BASELINE = 'FUSE baseline';
export const BASELINE_LONG = 'libfuse’s passthrough_ll (fuse-3.14.0) over a plain directory, writeback off';
export const BASELINE_NOTES: [string, string][] = [
  ['A sibling container', 'A Sandbox cannot host a second FUSE mount (no-new-privileges, no user namespaces), so passthrough_ll runs in a sibling container from the same image, on the same VM and kernel; the tool runs as the same uid 501.'],
  ['Its own defaults', 'passthrough_ll runs as root with no credential switch, up to 10 threads and a 1.0 s cache timeout. It keeps nothing beyond the directory: no recording, no Commit.'],
  ['It slows with size', 'passthrough_ll finds inodes in one mutex-guarded list, so it slows as the file count grows; part of a lead at 100,000 files is that list. An indexed server (passthrough_hp) was not measured.'],
];

/** Why a speed ratio against the reference is not like-for-like. */
export const NOT_LIKE_FOR_LIKE: [string, string][] = [
  ['No FUSE hop', 'The reference runs inside the kernel. Every LayerFS operation is a FUSE request to its daemon, a round trip every FUSE filesystem pays.'],
  ['Writes reach the daemon', 'Kernel writeback caching is off under the FUSE contract, so each buffered write reaches LayerFS; the reference only copies into page cache.'],
  ['Every change is recorded', 'LayerFS records each change so a Commit can capture it and mount it again later. The reference keeps nothing once the container goes.'],
  ['A ceiling, not a peer', 'Ratios show the cost of those properties against the fastest local path on this host. The like-for-like comparison is the FUSE baseline, libfuse’s passthrough_ll, measured in the same run.'],
];
