/*
  Warnings:

  - You are about to drop the column `field` on the `conditions` table. All the data in the column will be lost.
  - You are about to drop the column `operator` on the `conditions` table. All the data in the column will be lost.
  - You are about to drop the column `value` on the `conditions` table. All the data in the column will be lost.
  - Added the required column `condition_name` to the `conditions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `condition_operator` to the `conditions` table without a default value. This is not possible if the table is not empty.
  - Added the required column `condition_value` to the `conditions` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "conditions" DROP COLUMN "field",
DROP COLUMN "operator",
DROP COLUMN "value",
ADD COLUMN     "condition_name" VARCHAR(100) NOT NULL,
ADD COLUMN     "condition_operator" VARCHAR(10) NOT NULL,
ADD COLUMN     "condition_value" DOUBLE PRECISION NOT NULL;
