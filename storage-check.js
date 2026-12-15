// A redeploy wipes a container's own disk. When the CRM runs in a container, the database folder
// must be on a mounted volume, or every deploy starts with an empty CRM. This detects that case.
const fs = require('fs');
const path = require('path');

// True when `dir` is not on any mount listed in /proc/self/mountinfo (the container's root "/" does not count).
function unmountedDataDir(dir, mountinfo) {
  const mountPoints = mountinfo.split('\n').map((line) => line.split(' ')[4]).filter((m) => m && m !== '/');
  return !mountPoints.some((m) => dir === m || dir.startsWith(m + '/'));
}

// Set STORAGE_WARNING=off to silence it if the check is ever wrong for a particular setup.
function storageAtRisk(dbPath) {
  if (process.env.STORAGE_WARNING === 'off' || !fs.existsSync('/.dockerenv')) return false;
  try {
    return unmountedDataDir(path.dirname(path.resolve(dbPath)), fs.readFileSync('/proc/self/mountinfo', 'utf8'));
  } catch {
    return false;
  }
}

module.exports = { storageAtRisk, unmountedDataDir };
