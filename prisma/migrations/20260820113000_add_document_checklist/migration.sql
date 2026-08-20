CREATE TABLE "document_requirement" (
    "requirement_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "loan_type" "loan_type" NOT NULL,
    "document_name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_requirement_pkey" PRIMARY KEY ("requirement_id")
);

CREATE TABLE "document_submission" (
    "submission_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "client_id" UUID NOT NULL,
    "lead_id" UUID NOT NULL,
    "document_name" VARCHAR(100) NOT NULL,
    "submitted_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_submission_pkey" PRIMARY KEY ("submission_id")
);

CREATE UNIQUE INDEX "uq_document_requirement_client_loan_document" ON "document_requirement"("client_id", "loan_type", "document_name");

CREATE INDEX "idx_document_requirement_client_loan" ON "document_requirement"("client_id", "loan_type");

CREATE UNIQUE INDEX "uq_document_submission_client_lead_document" ON "document_submission"("client_id", "lead_id", "document_name");

CREATE INDEX "idx_document_submission_client_lead" ON "document_submission"("client_id", "lead_id");
