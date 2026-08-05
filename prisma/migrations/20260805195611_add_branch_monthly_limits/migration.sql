-- CreateTable
CREATE TABLE "branch_monthly_limits" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "branch" VARCHAR(255) NOT NULL,
    "monthly_limit" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "branch_monthly_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_branch_limit_client_branch" ON "branch_monthly_limits"("client_id", "branch");

-- CreateIndex
CREATE UNIQUE INDEX "uq_branch_monthly_limit" ON "branch_monthly_limits"("client_id", "branch");
