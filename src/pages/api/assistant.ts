import type { APIRoute } from 'astro'
import { handleAssistant } from '../../lib/assistant.mjs'
export const prerender = false
export const GET: APIRoute = ({request,locals}) => handleAssistant(request,locals.runtime.env)
export const POST: APIRoute = ({request,locals}) => handleAssistant(request,locals.runtime.env)
