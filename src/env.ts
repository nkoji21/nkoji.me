import { defineEnv, email, string } from "void/env";

export default defineEnv({
  COMMENT_ID_SECRET: string().optional(),
  COMMENT_NOTIFY_TO: email().optional(),
  TURNSTILE_SECRET_KEY: string().optional(),
});
