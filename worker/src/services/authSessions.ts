import type { Env } from "../index";

export async function revokeAllUserSessions(env: Env, userId: string): Promise<void> {
  await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userId).run();
}
