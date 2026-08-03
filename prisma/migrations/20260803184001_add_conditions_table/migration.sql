-- CreateTable
CREATE TABLE "conditions" (
    "condition_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "field" VARCHAR(100) NOT NULL,
    "operator" VARCHAR(10) NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conditions_pkey" PRIMARY KEY ("condition_id")
);

-- CreateIndex
CREATE INDEX "idx_conditions_client_id" ON "conditions"("client_id");
