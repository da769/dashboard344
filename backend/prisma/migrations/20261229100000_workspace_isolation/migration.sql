-- Preserve all existing rows in one workspace while making tenant ownership mandatory.
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Workspace" ("id", "name") VALUES ('ws_legacy_default', 'Default Workspace');

ALTER TABLE "User" ADD COLUMN "workspaceId" TEXT;
ALTER TABLE "Customer" ADD COLUMN "workspaceId" TEXT;
ALTER TABLE "Project" ADD COLUMN "workspaceId" TEXT;
ALTER TABLE "Invoice" ADD COLUMN "workspaceId" TEXT;
ALTER TABLE "Activity" ADD COLUMN "workspaceId" TEXT;

UPDATE "User" SET "workspaceId" = 'ws_legacy_default';
UPDATE "Customer" SET "workspaceId" = 'ws_legacy_default';
UPDATE "Project" SET "workspaceId" = 'ws_legacy_default';
UPDATE "Invoice" SET "workspaceId" = 'ws_legacy_default';
UPDATE "Activity" SET "workspaceId" = 'ws_legacy_default';

ALTER TABLE "User" ALTER COLUMN "workspaceId" SET NOT NULL;
ALTER TABLE "Customer" ALTER COLUMN "workspaceId" SET NOT NULL;
ALTER TABLE "Project" ALTER COLUMN "workspaceId" SET NOT NULL;
ALTER TABLE "Invoice" ALTER COLUMN "workspaceId" SET NOT NULL;
ALTER TABLE "Activity" ALTER COLUMN "workspaceId" SET NOT NULL;

ALTER TABLE "Project" DROP CONSTRAINT "Project_customerId_fkey";
ALTER TABLE "Invoice" DROP CONSTRAINT "Invoice_customerId_fkey";

CREATE UNIQUE INDEX "Customer_workspaceId_id_key" ON "Customer"("workspaceId", "id");

ALTER TABLE "User" ADD CONSTRAINT "User_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Customer" ADD CONSTRAINT "Customer_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Project" ADD CONSTRAINT "Project_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_workspaceId_fkey"
  FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Project" ADD CONSTRAINT "Project_workspaceId_customerId_fkey"
  FOREIGN KEY ("workspaceId", "customerId") REFERENCES "Customer"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Invoice" ADD CONSTRAINT "Invoice_workspaceId_customerId_fkey"
  FOREIGN KEY ("workspaceId", "customerId") REFERENCES "Customer"("workspaceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "Workspace_name_idx" ON "Workspace"("name");
CREATE INDEX "User_workspaceId_role_idx" ON "User"("workspaceId", "role");
CREATE INDEX "Customer_workspaceId_status_createdAt_idx" ON "Customer"("workspaceId", "status", "createdAt");
CREATE INDEX "Project_workspaceId_status_id_idx" ON "Project"("workspaceId", "status", "id");
CREATE INDEX "Project_workspaceId_customerId_idx" ON "Project"("workspaceId", "customerId");
CREATE INDEX "Project_workspaceId_completedAt_idx" ON "Project"("workspaceId", "completedAt");
CREATE INDEX "Invoice_workspaceId_status_issuedAt_idx" ON "Invoice"("workspaceId", "status", "issuedAt");
CREATE INDEX "Invoice_workspaceId_status_dueDate_idx" ON "Invoice"("workspaceId", "status", "dueDate");
CREATE INDEX "Invoice_workspaceId_paidAt_idx" ON "Invoice"("workspaceId", "paidAt");
CREATE INDEX "Invoice_workspaceId_customerId_idx" ON "Invoice"("workspaceId", "customerId");
CREATE INDEX "Activity_workspaceId_createdAt_idx" ON "Activity"("workspaceId", "createdAt");
