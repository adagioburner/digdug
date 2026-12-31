/**
 * The login, as a cookie. The page's scripts cannot read it, it goes to this site
 * alone, and the browser sends it by itself, with a socket too, so that it is
 * never in an address.
 */
const NAME = 'digdug_login';

export function tokenIn(request: Request): string | null {
  for (const pair of (request.headers.get('Cookie') ?? '').split(';')) {
    const [name, value] = pair.trim().split('=');
    if (name === NAME && value) return value;
  }
  return null;
}

export function loginCookie(token: string, days: number, secure: boolean): string {
  return cookie(token, days * 24 * 60 * 60, secure);
}

export function noLoginCookie(secure: boolean): string {
  return cookie('', 0, secure);
}

/** `Secure` is left out only where the site itself is not, on a developer's own machine. */
function cookie(value: string, seconds: number, secure: boolean): string {
  return `${NAME}=${value}; Path=/api; Max-Age=${seconds}; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}`;
}
