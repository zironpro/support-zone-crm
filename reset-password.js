// Reset a login's password from the command line — for when the owner is locked out.
//   npm run reset-password                          → lists the usernames
//   npm run reset-password -- <username> <new password>
// On Dokploy, run it in the application's container terminal (the database path comes from DB_PATH).
// It also re-enables the account and logs it out everywhere.
const { db } = require('./db');
const L = require('./logic');

const [username, password] = process.argv.slice(2);

if (!username) {
  const users = db.prepare('SELECT username, name, role, active FROM users ORDER BY role DESC, name').all();
  if (!users.length) {
    console.log('No users yet — open the CRM in the browser to create the owner account.');
  } else {
    console.log('Usernames:');
    for (const u of users) console.log(`  ${u.username.padEnd(24)} ${u.name} (${u.role}${u.active ? '' : ', disabled'})`);
    console.log('\nReset one with: npm run reset-password -- <username> <new password>');
  }
  process.exit(0);
}

const user = db.prepare('SELECT id, name, username FROM users WHERE username = ?').get(username);
if (!user) {
  console.error(`No user with username "${username}". Run without arguments to list usernames.`);
  process.exit(1);
}
try {
  L.validatePassword(password);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
db.prepare('UPDATE users SET password_hash = ?, active = 1 WHERE id = ?').run(L.hashPassword(password), user.id);
db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
console.log(`Password reset for ${user.name} (${user.username}). Log in with the new password, then change it under My account → Password.`);
