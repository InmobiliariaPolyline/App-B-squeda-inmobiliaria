import { AXIOS_TIMEOUT_MS, COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { ForbiddenError } from "@shared/_core/errors";
import axios, { type AxiosInstance } from "axios";
import { parse as parseCookieHeader } from "cookie";
import type { Request } from "express";
import { SignJWT, jwtVerify } from "jose";
import type { User } from "../../drizzle/schema";
import * as db from "../db";
import { ENV } from "./env";

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0;

export type SessionPayload = {
  openId: string;
  appId: string;
  name: string;
};

const EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
const GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
const GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;

class OAuthService {
  constructor(private client: ReturnType<typeof axios.create>) {
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
  }

  private decodeState(state: string): string {
    return atob(state);
  }

  async getTokenByCode(code: string, state: string) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state),
    };
    const { data } = await this.client.post(EXCHANGE_TOKEN_PATH, payload);
    return data;
  }

  async getUserInfoByToken(token: any) {
    const { data } = await this.client.post(GET_USER_INFO_PATH, {
      accessToken: token.accessToken,
    });
    return data;
  }
}

class SDKServer {
  private readonly client: AxiosInstance;
  private readonly oauthService: OAuthService;

  constructor() {
    this.client = axios.create({
      baseURL: ENV.oAuthServerUrl,
      timeout: AXIOS_TIMEOUT_MS,
    });
    this.oauthService = new OAuthService(this.client);
  }

  private getSessionSecret() {
    // CLAVE FIJA PARA EVITAR ERROR DE ZERO-LENGTH KEY
    const secret = "Kirito_Secret_Key_998877_UPN_Erick";
    return new TextEncoder().encode(secret);
  }

  async createSessionToken(openId: string, options: any = {}) {
    return this.signSession({
      openId,
      appId: ENV.appId,
      name: options.name || "",
    }, options);
  }

  async signSession(payload: SessionPayload, options: any = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
    const secretKey = this.getSessionSecret();

    return new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(expirationSeconds)
      .sign(secretKey);
  }

  async verifySession(cookieValue: string | undefined | null) {
    if (!cookieValue) return null;
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, { algorithms: ["HS256"] });
      return payload as unknown as SessionPayload;
    } catch (error) {
      return null;
    }
  }

  async getUserInfoWithJwt(jwtToken: string) {
    const { data } = await this.client.post(GET_USER_INFO_WITH_JWT_PATH, {
      jwtToken,
      projectId: ENV.appId,
    });
    return data as any;
  }

  async authenticateRequest(req: Request): Promise<User> {
    const cookieHeader = req.headers.cookie || "";
    const cookies = new Map(Object.entries(parseCookieHeader(cookieHeader)));
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);

    if (!session) throw ForbiddenError("Invalid session cookie");

    let user = await db.getUserByOpenId(session.openId);

    if (!user) {
      const userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? "oauth",
        lastSignedIn: new Date(),
      });
      user = await db.getUserByOpenId(userInfo.openId);
    }

    if (!user) throw ForbiddenError("User not found");
    return user;
  }
}

export const sdk = new SDKServer();