import path from 'node:path'

/**
 * DB_PATH wins. On Railway, when a volume is mounted, the file lives on that
 * volume as family.db (mount the volume at /data so this is /data/family.db).
 * Locally it stays in data/family.db.
 */
export function resolveDbPath(root, env = process.env) {
  if (env.DB_PATH) return env.DB_PATH
  if (env.RAILWAY_VOLUME_MOUNT_PATH) {
    return path.join(env.RAILWAY_VOLUME_MOUNT_PATH, 'family.db')
  }
  return path.join(root, 'data', 'family.db')
}
