-- CreateTable
CREATE TABLE "EcosystemUpdate" (
    "id" TEXT NOT NULL,
    "ecosystemId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "url" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "dataOrigin" "DataOrigin" NOT NULL DEFAULT 'INGESTED',
    "freshness" "Freshness" NOT NULL DEFAULT 'CURRENT',
    "verification" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "sourceRetrievedAt" TIMESTAMP(3) NOT NULL,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "EcosystemUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EcosystemUpdate_sourceId_url_key" ON "EcosystemUpdate"("sourceId", "url");

-- CreateIndex
CREATE INDEX "EcosystemUpdate_ecosystemId_publishedAt_idx" ON "EcosystemUpdate"("ecosystemId", "publishedAt");

-- CreateIndex
CREATE INDEX "EcosystemUpdate_deletedAt_idx" ON "EcosystemUpdate"("deletedAt");

-- AddForeignKey
ALTER TABLE "EcosystemUpdate" ADD CONSTRAINT "EcosystemUpdate_ecosystemId_fkey" FOREIGN KEY ("ecosystemId") REFERENCES "Ecosystem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EcosystemUpdate" ADD CONSTRAINT "EcosystemUpdate_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Source"("id") ON DELETE CASCADE ON UPDATE CASCADE;
