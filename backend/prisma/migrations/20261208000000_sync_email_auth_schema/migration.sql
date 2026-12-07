-- 1. Add missing email_verified column to users
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "email_verified" BOOLEAN NOT NULL DEFAULT false;

-- 2. Align otp_tokens from phone to email
DROP INDEX IF EXISTS "otp_tokens_phone_idx";
ALTER TABLE "otp_tokens" DROP COLUMN IF EXISTS "phone";
ALTER TABLE "otp_tokens" ADD COLUMN IF NOT EXISTS "email" TEXT NOT NULL DEFAULT '';
ALTER TABLE "otp_tokens" ALTER COLUMN "email" DROP DEFAULT;
CREATE INDEX IF NOT EXISTS "otp_tokens_email_idx" ON "otp_tokens"("email");

-- 3. Create missing password_reset_tokens table and indexes
CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "password_reset_tokens_token_key" ON "password_reset_tokens"("token");
CREATE INDEX IF NOT EXISTS "password_reset_tokens_email_idx" ON "password_reset_tokens"("email");