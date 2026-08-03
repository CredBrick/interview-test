-- CreateEnum
CREATE TYPE "approval_status" AS ENUM ('Approved', 'Pending', 'Rejected');

-- CreateEnum
CREATE TYPE "lead_status" AS ENUM ('Fresh Lead', 'Documents Received', 'Review Approval', 'Approved', 'Rejected');

-- CreateEnum
CREATE TYPE "loan_type" AS ENUM ('payday', 'emi');

-- CreateTable
CREATE TABLE "customers" (
    "customer_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "mobile" VARCHAR(20) NOT NULL,
    "email" VARCHAR(100) NOT NULL,
    "alternate_mobile" VARCHAR(20),
    "official_email" VARCHAR(100),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("customer_id")
);

-- CreateTable
CREATE TABLE "leads" (
    "lead_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "branch" VARCHAR(255) NOT NULL,
    "status" "lead_status" NOT NULL DEFAULT 'Fresh Lead',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("lead_id")
);

-- CreateTable
CREATE TABLE "approval" (
    "approval_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "loan_no" VARCHAR(255),
    "row_no" SERIAL NOT NULL,
    "lead_id" UUID NOT NULL,
    "loan_type" "loan_type" NOT NULL DEFAULT 'payday',
    "branch" VARCHAR(255) NOT NULL,
    "loan_amt_approved" DOUBLE PRECISION NOT NULL DEFAULT 0.00,
    "tenure" INTEGER NOT NULL DEFAULT 0,
    "roi" DOUBLE PRECISION NOT NULL,
    "salary_date" VARCHAR(255),
    "repay_date" TIMESTAMP(6) NOT NULL,
    "processing_fee" DOUBLE PRECISION NOT NULL DEFAULT 0.00,
    "processing_fee_percent" DOUBLE PRECISION NOT NULL DEFAULT 0.00,
    "gst" DOUBLE PRECISION NOT NULL DEFAULT 0.00,
    "alternate_mobile" VARCHAR(20) NOT NULL,
    "official_email" VARCHAR(100) NOT NULL,
    "monthly_income" DOUBLE PRECISION NOT NULL DEFAULT 0.00,
    "cibil" INTEGER NOT NULL,
    "status" "approval_status" NOT NULL,
    "final_remark" VARCHAR(255),
    "loan_purpose" VARCHAR(255),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client_id" UUID NOT NULL,

    CONSTRAINT "approval_pkey" PRIMARY KEY ("approval_id")
);

-- CreateIndex
CREATE INDEX "idx_customers_client_id" ON "customers"("client_id");

-- CreateIndex
CREATE INDEX "idx_leads_client_status" ON "leads"("client_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "approval_lead_id_key" ON "approval"("lead_id");

-- CreateIndex
CREATE INDEX "idx_approval_loan_no" ON "approval"("loan_no");

-- CreateIndex
CREATE INDEX "idx_approval_client_repay_date" ON "approval"("client_id", "repay_date");

-- CreateIndex
CREATE INDEX "idx_approval_lead_status" ON "approval"("lead_id", "status");

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "approval" ADD CONSTRAINT "approval_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("lead_id") ON DELETE NO ACTION ON UPDATE NO ACTION;
