import type { AstroCookies } from "astro";

const SESSION_COOKIE_NAME = "wixSession";

export interface MemberSession {
  memberId: string;
  accessToken: string;
}

export interface MemberProfile {
  memberId: string;
  email?: string;
  name?: string;
  phone?: string;
}

interface WixSessionCookie {
  tokens?: {
    accessToken?: {
      value?: string;
      expiresAt?: number;
    };
    refreshToken?: {
      role?: string;
    };
  };
}

interface TokenInfo {
  active: boolean;
  subjectType: "APP" | "USER" | "MEMBER" | "VISITOR" | "UNKNOWN";
  subjectId: string;
}

export function getLoginUrl(pathname: string, search = ""): string {
  const returnToUrl = `${pathname}${search}`;
  return `/api/auth/login?returnToUrl=${encodeURIComponent(returnToUrl)}`;
}

export async function getMemberSession(cookies: AstroCookies): Promise<MemberSession | null> {
  const accessToken = getAccessToken(cookies);

  if (!accessToken) {
    return null;
  }

  try {
    const tokenInfo = await getTokenInfo(accessToken);
    if (!tokenInfo.active || tokenInfo.subjectType !== "MEMBER") {
      return null;
    }

    return {
      memberId: tokenInfo.subjectId,
      accessToken,
    };
  } catch {
    return null;
  }
}

async function getTokenInfo(token: string): Promise<TokenInfo> {
  const response = await fetch("https://www.wixapis.com/oauth2/token-info", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) {
    throw new Error(`Failed to get token info: ${response.status}`);
  }

  return (await response.json()) as TokenInfo;
}

export async function getMemberProfile(cookies: AstroCookies): Promise<MemberProfile | null> {
  const session = await getMemberSession(cookies);

  if (!session) {
    return null;
  }

  return {
    memberId: session.memberId,
  };
}

function getAccessToken(cookies: AstroCookies): string | null {
  const cookie = cookies.get(SESSION_COOKIE_NAME);
  if (!cookie?.value) {
    return null;
  }

  try {
    const session = JSON.parse(cookie.value) as WixSessionCookie;
    const token = session.tokens?.accessToken;
    const role = session.tokens?.refreshToken?.role;

    if (!token?.value || role !== "member") {
      return null;
    }

    if (token.expiresAt && token.expiresAt <= Date.now() / 1000) {
      return null;
    }

    return token.value;
  } catch {
    return null;
  }
}
