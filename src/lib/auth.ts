import { SignJWT, jwtVerify } from "jose"; import { cookies } from "next/headers";
const secret = new TextEncoder().encode(process.env.JWT_SECRET || "development-secret-change-me"); const COOKIE="ics_auto_session";
export async function createToken(userId:string){return new SignJWT({userId}).setProtectedHeader({alg:"HS256"}).setIssuedAt().setExpirationTime("7d").sign(secret)}
export async function getUserId(){const token=cookies().get(COOKIE)?.value; if(!token)return null; try {return (await jwtVerify(token,secret)).payload.userId as string}catch{return null}}
export const sessionCookie={name:COOKIE,options:{httpOnly:true,sameSite:"lax" as const,secure:process.env.NODE_ENV==="production",path:"/",maxAge:60*60*24*7}};
