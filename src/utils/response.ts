import type { APIContext } from 'astro';

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
    },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

export function successResponse(data?: unknown, message?: string): Response {
  return jsonResponse({ data, message }, 200);
}
