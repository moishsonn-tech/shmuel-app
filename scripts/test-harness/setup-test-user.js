// One-time (idempotent — safe to re-run) setup: creates the dedicated test-harness auth user
// and adds it to the allowlist, so checks can sign in without ever touching a real inbox.
// Run manually: node setup-test-user.js
import crypto from 'node:crypto';
import { config } from './lib/config.js';
import { supabaseAdmin } from './lib/supabaseAdmin.js';

async function findUserByEmail(admin, email) {
  // Small user base — one page covers it. If this project ever has >1000 auth users, page here.
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users.find(u => u.email?.toLowerCase() === email.toLowerCase()) || null;
}

async function main() {
  const admin = supabaseAdmin();
  const email = config.testUserEmail;

  let user = await findUserByEmail(admin, email);
  let password = config.testUserPassword;

  if (!user) {
    password = password || crypto.randomBytes(18).toString('base64url');
    const { data, error } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, // no real inbox needed — this bypasses magic-link entirely
    });
    if (error) throw error;
    user = data.user;
    console.log(`Created test auth user ${email}.`);
  } else if (!password) {
    // User exists but we don't have the password on file — reset it so we have a known value.
    password = crypto.randomBytes(18).toString('base64url');
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) throw error;
    console.log(`Test auth user ${email} already existed; reset its password (none was on file).`);
  } else {
    console.log(`Test auth user ${email} already exists and TEST_USER_PASSWORD is already set — nothing to do.`);
  }

  const { error: allowErr } = await admin
    .from('allowed_emails')
    .upsert({ email, added_by: 'test-harness-setup' }, { onConflict: 'email' });
  if (allowErr) throw allowErr;
  console.log(`Confirmed ${email} is on the allowlist.`);

  if (config.testUserPassword !== password) {
    console.log(`\nAdd this to the repo-root .env (it isn't there yet, or didn't match):\n`);
    console.log(`TEST_USER_EMAIL=${email}`);
    console.log(`TEST_USER_PASSWORD=${password}\n`);
  } else {
    console.log('\n.env already has the matching credentials — ready to run checks.');
  }
}

main().catch(e => { console.error('setup-test-user failed:', e.message); process.exit(1); });
