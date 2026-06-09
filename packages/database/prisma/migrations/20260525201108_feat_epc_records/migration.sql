-- CreateTable: epc_records
CREATE TABLE "epc_records" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "createdById" TEXT,
    "postcode" TEXT,
    "address" TEXT,
    "address1" TEXT,
    "address2" TEXT,
    "address3" TEXT,
    "town" TEXT,
    "county" TEXT,
    "uprn" TEXT,
    "lmkKey" TEXT,
    "certificateNumber" TEXT,
    "certificateUrl" TEXT,
    "assessorName" TEXT,
    "assessorTelephone" TEXT,
    "assessorEmail" TEXT,
    "accreditationScheme" TEXT,
    "accreditationAssessorId" TEXT,
    "accreditationTelephone" TEXT,
    "accreditationEmail" TEXT,
    "assessorDeclaration" TEXT,
    "assessmentDate" TIMESTAMP(3),
    "certificateDate" TIMESTAMP(3),
    "assessmentType" TEXT,
    "propertyType" TEXT,
    "builtForm" TEXT,
    "totalFloorArea" DOUBLE PRECISION,
    "currentEnergyRating" TEXT,
    "currentEnergyScore" INTEGER,
    "potentialEnergyRating" TEXT,
    "potentialEnergyScore" INTEGER,
    "lodgementDate" TIMESTAMP(3),
    "inspectionDate" TIMESTAMP(3),
    "validUntil" TIMESTAMP(3),
    "certificateImageUrl" TEXT,
    "certificatePdfUrl" TEXT,
    "source" TEXT NOT NULL DEFAULT 'EPC_API',
    "status" TEXT NOT NULL DEFAULT 'FOUND',
    "renewalStatus" TEXT NOT NULL DEFAULT 'NOT_STARTED',
    "followUpDate" TIMESTAMP(3),
    "renewalNotes" TEXT,
    "assignedToUserId" TEXT,
    "matchConfidence" DOUBLE PRECISION,
    "rawApiResponse" JSONB,
    "shareToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "epc_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable: epc_search_logs
CREATE TABLE "epc_search_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "postcode" TEXT,
    "query" TEXT,
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "epc_search_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "epc_records_shareToken_key" ON "epc_records"("shareToken");
CREATE UNIQUE INDEX "epc_records_tenantId_lmkKey_key" ON "epc_records"("tenantId", "lmkKey");
CREATE INDEX "epc_records_tenantId_idx" ON "epc_records"("tenantId");
CREATE INDEX "epc_records_postcode_idx" ON "epc_records"("postcode");
CREATE INDEX "epc_records_status_idx" ON "epc_records"("status");
CREATE INDEX "epc_records_renewalStatus_idx" ON "epc_records"("renewalStatus");
CREATE INDEX "epc_records_validUntil_idx" ON "epc_records"("validUntil");
CREATE INDEX "epc_records_createdById_idx" ON "epc_records"("createdById");
CREATE INDEX "epc_search_logs_tenantId_idx" ON "epc_search_logs"("tenantId");
CREATE INDEX "epc_search_logs_postcode_idx" ON "epc_search_logs"("postcode");
CREATE INDEX "epc_search_logs_createdAt_idx" ON "epc_search_logs"("createdAt");

-- AddForeignKey
ALTER TABLE "epc_records" ADD CONSTRAINT "epc_records_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "epc_records" ADD CONSTRAINT "epc_records_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
