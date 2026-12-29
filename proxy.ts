import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const role = request.cookies.get('payassure-role')?.value;
  const pathname = request.nextUrl.pathname;

  if (!role && (pathname.startsWith('/driver') || pathname.startsWith('/owner') || pathname.startsWith('/sacco'))) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const rolePrefix = role === 'DRIVER' ? '/driver' : role === 'SACCO' ? '/sacco' : role === 'TRACTOR_OWNER' || role === 'OWNER' ? '/owner' : null;
  if (role && rolePrefix && !pathname.startsWith(rolePrefix)) {
    const url = new URL(rolePrefix, request.url);
    url.searchParams.set('notice', 'That page is only available for another role');
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/driver/:path*', '/owner/:path*', '/sacco/:path*'],
};
