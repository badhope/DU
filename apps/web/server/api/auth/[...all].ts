import { fromWebHandler } from 'h3'
import { auth } from '../../utils/auth'

/**
 * Better Auth 全量路由：/api/auth/sign-up/email、/api/auth/sign-in/email、
 * /api/auth/get-session、/api/auth/sign-out 等都由 auth.handler 接管。
 */
export default fromWebHandler((request) => auth.handler(request))