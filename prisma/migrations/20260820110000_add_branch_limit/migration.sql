CREATE TABLE "branch_limit" (
    "limit_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "branch" VARCHAR(255) NOT NULL,
    "limit_amount" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branch_limit_pkey" PRIMARY KEY ("limit_id")
);

CREATE UNIQUE INDEX "uq_branch_limit_client_branch" ON "branch_limit"("client_id", "branch");

CREATE INDEX "idx_branch_limit_client_id" ON "branch_limit"("client_id");

CREATE INDEX "idx_approval_client_branch_status_created" ON "approval"("client_id", "branch", "status", "created_at");
