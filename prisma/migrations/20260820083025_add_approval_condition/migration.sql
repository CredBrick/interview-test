-- CreateEnum
CREATE TYPE "condition_operator" AS ENUM ('gt', 'gte', 'lt', 'lte', 'eq', 'neq');

-- CreateTable
CREATE TABLE "approval_condition" (
    "condition_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "field" VARCHAR(100) NOT NULL,
    "operator" "condition_operator" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_condition_pkey" PRIMARY KEY ("condition_id")
);

-- CreateIndex
CREATE INDEX "idx_condition_client_active" ON "approval_condition"("client_id", "is_active");
