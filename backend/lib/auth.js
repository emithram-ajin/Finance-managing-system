import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const TOKEN_TTL_SECONDS = 8 * 60 * 60

function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.')
  }
  return secret
}

export async function hashPassword(password) {
  const salt = randomBytes(16)
  const hash = await scrypt(password, salt, 64)
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`
}

export async function verifyPassword(password, storedHash) {
  const [algorithm, saltHex, hashHex, ...extra] = String(storedHash).split('$')
  if (algorithm !== 'scrypt' || !saltHex || !hashHex || extra.length) return false

  const salt = Buffer.from(saltHex, 'hex')
  const expected = Buffer.from(hashHex, 'hex')
  if (salt.length !== 16 || expected.length !== 64) return false

  const actual = await scrypt(password, salt, expected.length)
  return timingSafeEqual(actual, expected)
}

export function createAuthToken(userId) {
  const now = Math.floor(Date.now() / 1000)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, iat: now, exp: now + TOKEN_TTL_SECONDS })
  ).toString('base64url')
  const content = `${header}.${payload}`
  const signature = createHmac('sha256', getJwtSecret()).update(content).digest('base64url')
  return `${content}.${signature}`
}

export function verifyAuthToken(token) {
  const [headerPart, payloadPart, signaturePart, ...extra] = String(token || '').split('.')
  if (!headerPart || !payloadPart || !signaturePart || extra.length) return null

  try {
    const header = JSON.parse(Buffer.from(headerPart, 'base64url').toString('utf8'))
    const payload = JSON.parse(Buffer.from(payloadPart, 'base64url').toString('utf8'))
    if (header.alg !== 'HS256' || typeof payload.sub !== 'string') {
      return null
    }

    const content = `${headerPart}.${payloadPart}`
    const expected = createHmac('sha256', getJwtSecret()).update(content).digest()
    const actual = Buffer.from(signaturePart, 'base64url')
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
    if (!Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null

    return { userId: payload.sub }
  } catch (error) {
    if (error.message.startsWith('JWT_SECRET')) throw error
    return null
  }
}

export function readAuthCookie(request) {
  const cookie = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth_token='))
  return cookie ? cookie.slice('auth_token='.length) : ''
}

export function setAuthCookie(response, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader(
    'Set-Cookie',
    `auth_token=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${TOKEN_TTL_SECONDS}${secure}`
  )
}

export function clearAuthCookie(response) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader(
    'Set-Cookie',
    `auth_token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  )
}
