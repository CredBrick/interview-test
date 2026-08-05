-- CreateTable
CREATE TABLE "approval_conditions" (
    "condition_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "field_name" VARCHAR(100) NOT NULL,
    "operator" VARCHAR(20) NOT NULL,
    "value" VARCHAR(255) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "approval_conditions_pkey" PRIMARY KEY ("condition_id")
);

-- CreateIndex
CREATE INDEX "idx_approval_conditions_client_active" ON "approval_conditions"("client_id", "is_active");
