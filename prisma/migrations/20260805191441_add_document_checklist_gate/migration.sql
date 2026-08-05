-- CreateTable
CREATE TABLE "loan_required_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "loan_type" "loan_type" NOT NULL,
    "document_name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "loan_required_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_submitted_documents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "lead_id" UUID NOT NULL,
    "document_name" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "lead_submitted_documents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_loan_req_doc_client_type" ON "loan_required_documents"("client_id", "loan_type");

-- CreateIndex
CREATE UNIQUE INDEX "uq_loan_req_doc" ON "loan_required_documents"("client_id", "loan_type", "document_name");

-- CreateIndex
CREATE INDEX "idx_lead_sub_doc_client_lead" ON "lead_submitted_documents"("client_id", "lead_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_lead_sub_doc" ON "lead_submitted_documents"("client_id", "lead_id", "document_name");
