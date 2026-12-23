import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const redirectUri = 'http://localhost:8765/oauth2callback';
const scope = 'https://www.googleapis.com/auth/gmail.readonly';
const readline = createInterface({ input: stdin, output: stdout });

try {
  const clientId = (await readline.question('Google OAuth client ID: ')).trim();
  const clientSecret = (await readline.question('Google OAuth client secret: ')).trim();
  if (!clientId || !clientSecret) throw new Error('Client ID and client secret are required.');

  const state = randomBytes(32).toString('base64url');
  const verifier = randomBytes(48).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizationUrl.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope,
    access_type: 'offline',
    prompt: 'consent select_account',
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
  }).toString();

  let resolveCode;
  let rejectCode;
  const authorizationCode = new Promise((resolve, reject) => { resolveCode = resolve; rejectCode = reject; });
  const server = createServer((request, response) => {
    const callback = new URL(request.url, redirectUri);
    if (callback.pathname !== '/oauth2callback') {
      response.writeHead(404).end('Not found');
      return;
    }
    if (callback.searchParams.get('state') !== state) {
      response.writeHead(400).end('OAuth state did not match. Close this page and restart the authorization step.');
      rejectCode(new Error('OAuth state did not match.'));
      return;
    }
    const code = callback.searchParams.get('code');
    if (!code) {
      response.writeHead(400).end('Google authorization was not completed.');
      rejectCode(new Error(`Google authorization failed: ${callback.searchParams.get('error') || 'no authorization code returned'}.`));
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Google authorization complete. You can close this tab and return to the terminal.');
    resolveCode(code);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(8765, 'localhost', resolve);
  });
  console.log('\nOpen this URL and authorize the headshotscout.support@gmail.com account:');
  console.log(authorizationUrl.toString());
  console.log('\nWaiting for Google to return to localhost:8765…');

  try {
    const code = await authorizationCode;
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: verifier,
      }),
    });
    const tokens = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok) throw new Error(`Google token exchange failed with HTTP ${tokenResponse.status}: ${tokens.error || 'unknown error'}.`);
    if (!tokens.refresh_token) throw new Error('Google did not return a refresh token. Revoke this app from your Google Account security settings, then run the setup again.');
    if (tokens.scope && !tokens.scope.split(' ').includes(scope)) throw new Error('The returned grant does not include gmail.readonly.');
    console.log('\nSave this refresh token directly as the Cloudflare secret GMAIL_REFRESH_TOKEN. Do not share it in chat or commit it:');
    console.log(tokens.refresh_token);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
} catch (error) {
  console.error(error?.message || 'OAuth setup failed.');
  process.exitCode = 1;
} finally {
  readline.close();
}
