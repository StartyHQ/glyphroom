const EXISTING_ACCOUNT_POSTS = new Set([
  'get-session',
  'sign-in/email',
  'sign-out',
  'email-otp/send-verification-otp',
  'email-otp/verify-email',
  'email-otp/request-password-reset',
  'email-otp/reset-password',
]);

// Only forward the operations used by existing accounts. Social sign-in and
// passwordless OTP sign-in can also create users, so neither is allowed.
export function allowsExistingAccountAuth(request: Request, path: string) {
  if (new URL(request.url).pathname !== `/api/auth/${path}`) return false;
  if (request.method === 'GET') return path === 'get-session';
  return request.method === 'POST' && EXISTING_ACCOUNT_POSTS.has(path);
}

// Without the Domain Neon's server sets, a shared parent (previews on one tunnel domain) can't share sessions across apps.
// The preview sits in the editor's frame, another site: browsers that block third-party cookies keep it only Partitioned.
export function ownCookies(setCookies: string[], preview: boolean): string[] {
  return setCookies.flatMap((cookie) => {
    const own = cookie.replace(/;\s*domain=[^;]*/gi, '');
    // A copy kept from before the mark would be sent beside the new one, so it goes first.
    return preview ? [unmarked(own), `${own}; Partitioned`] : [own];
  });
}

function unmarked(cookie: string) {
  const name = cookie.slice(0, cookie.indexOf('='));
  const path = /;\s*path=([^;]*)/i.exec(cookie)?.[1] ?? '/';
  return `${name}=; Path=${path}; Max-Age=0; HttpOnly; Secure; SameSite=None`;
}
