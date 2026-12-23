ALTER TABLE "Invoice"
  ADD COLUMN "dueDate" TIMESTAMP(3),
  ADD COLUMN "paidAt" TIMESTAMP(3);

ALTER TABLE "Project"
  ADD COLUMN "completedAt" TIMESTAMP(3);

CREATE INDEX "Project_completedAt_idx" ON "Project"("completedAt");
CREATE INDEX "Invoice_status_dueDate_idx" ON "Invoice"("status", "dueDate");
CREATE INDEX "Invoice_paidAt_idx" ON "Invoice"("paidAt");
CREATE INDEX "Activity_createdAt_idx" ON "Activity"("createdAt");
