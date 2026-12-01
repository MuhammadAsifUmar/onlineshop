import { assertEnv } from '@/lib/env'

/** Validate deployment configuration before the server starts handling requests. */
export async function register() {
  assertEnv()
}
