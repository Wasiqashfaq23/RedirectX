-- Initial ScaleLink schema. Generated from the reviewed Prisma model declarations.
-- Migration execution and Prisma drift validation are pending the installation gate.

CREATE TYPE "Role" AS ENUM ('OWNER', 'ADMIN', 'EDITOR', 'VIEWER');

CREATE TYPE "LinkStatus" AS ENUM ('DRAFT', 'PENDING', 'REJECTED', 'SCHEDULED', 'ACTIVE', 'DISABLED', 'EXPIRED', 'ARCHIVED', 'QUARANTINED', 'DELETED');

CREATE TABLE "User" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "avatarUrl" TEXT,
  "emailVerifiedAt" TIMESTAMP(3),
  "pendingEmail" TEXT,
  "platformAdmin" BOOLEAN NOT NULL DEFAULT false,
  "suspendedAt" TIMESTAMP(3),
  "suspensionReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Session" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "csrfHash" TEXT NOT NULL,
  "userAgent" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AccountToken" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "payload" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccountToken_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TwoFactorCredential" (
  "userId" TEXT NOT NULL,
  "encryptedSecret" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "lastCounter" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TwoFactorCredential_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "RecoveryCode" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "codeHash" TEXT NOT NULL,
  "usedAt" TIMESTAMP(3),
  CONSTRAINT "RecoveryCode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserPreference" (
  "userId" TEXT NOT NULL,
  "theme" TEXT NOT NULL DEFAULT 'system',
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
  "categories" JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "Workspace" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "logoUrl" TEXT,
  "personal" BOOLEAN NOT NULL DEFAULT false,
  "ownerId" TEXT NOT NULL,
  "suspendedAt" TIMESTAMP(3),
  "suspensionReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WorkspaceSettings" (
  "workspaceId" TEXT NOT NULL,
  "requireApproval" BOOLEAN NOT NULL DEFAULT false,
  "retentionDays" INTEGER NOT NULL DEFAULT 90,
  "defaultDomainId" TEXT,
  "defaultExpiryDays" INTEGER,
  "prohibitedDomains" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "allowedCountries" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "blockedCountries" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "ipAllowlist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "ipBlocklist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  CONSTRAINT "WorkspaceSettings_pkey" PRIMARY KEY ("workspaceId")
);

CREATE TABLE "WorkspaceMember" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "role" "Role" NOT NULL DEFAULT 'VIEWER',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Invitation" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "role" "Role" NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Invitation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomDomain" (
  "id" TEXT NOT NULL,
  "hostname" TEXT NOT NULL,
  "workspaceId" TEXT,
  "platform" BOOLEAN NOT NULL DEFAULT false,
  "verifiedAt" TIMESTAMP(3),
  "verificationToken" TEXT NOT NULL,
  "verificationMethod" TEXT NOT NULL DEFAULT 'TXT',
  "fallbackUrl" TEXT,
  "errorMessage" TEXT,
  "tlsStatus" TEXT NOT NULL DEFAULT 'UNMANAGED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CustomDomain_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DomainVerification" (
  "id" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "success" BOOLEAN NOT NULL,
  "detail" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DomainVerification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Folder" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "parentId" TEXT,
  CONSTRAINT "Folder_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Tag" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "color" TEXT NOT NULL DEFAULT '#2563eb',
  CONSTRAINT "Tag_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Link" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "domainId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "title" TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "status" "LinkStatus" NOT NULL DEFAULT 'ACTIVE',
  "previousStatus" "LinkStatus",
  "createdBy" TEXT NOT NULL,
  "folderId" TEXT,
  "campaignId" TEXT,
  "startsAt" TIMESTAMP(3),
  "expiresAt" TIMESTAMP(3),
  "maxClicks" INTEGER,
  "clickCount" INTEGER NOT NULL DEFAULT 0,
  "version" INTEGER NOT NULL DEFAULT 0,
  "oneTime" BOOLEAN NOT NULL DEFAULT false,
  "passwordHash" TEXT,
  "fallbackUrl" TEXT,
  "preview" BOOLEAN NOT NULL DEFAULT false,
  "conversionTracking" BOOLEAN NOT NULL DEFAULT false,
  "pinned" BOOLEAN NOT NULL DEFAULT false,
  "allowedCountries" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "blockedCountries" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "ipAllowlist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "ipBlocklist" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "utm" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "approvedAt" TIMESTAMP(3),
  "lastAccessedAt" TIMESTAMP(3),
  "healthStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
  "useUnhealthyFallback" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "Link_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LinkTag" (
  "linkId" TEXT NOT NULL,
  "tagId" TEXT NOT NULL,
  CONSTRAINT "LinkTag_pkey" PRIMARY KEY ("linkId", "tagId")
);

CREATE TABLE "FavoriteLink" (
  "userId" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  CONSTRAINT "FavoriteLink_pkey" PRIMARY KEY ("userId", "linkId")
);

CREATE TABLE "LinkRevision" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "before" JSONB NOT NULL,
  "after" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LinkRevision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RedirectRule" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "priority" INTEGER NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "destination" TEXT NOT NULL,
  "conditions" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RedirectRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Experiment" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "winnerId" TEXT,
  "history" JSONB NOT NULL DEFAULT '[]'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Experiment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExperimentVariant" (
  "id" TEXT NOT NULL,
  "experimentId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "destination" TEXT NOT NULL,
  "weight" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "ExperimentVariant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ConversionEvent" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "variantId" TEXT,
  "eventKey" TEXT NOT NULL,
  "goal" TEXT NOT NULL,
  "value" DECIMAL(14,4) NOT NULL DEFAULT 0,
  "visitorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ConversionEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClickEvent" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "visitorId" TEXT NOT NULL,
  "success" BOOLEAN NOT NULL DEFAULT true,
  "reason" TEXT,
  "destination" TEXT,
  "country" TEXT,
  "region" TEXT,
  "device" TEXT NOT NULL,
  "os" TEXT NOT NULL,
  "browser" TEXT NOT NULL,
  "language" TEXT,
  "referrer" TEXT,
  "utm" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "ruleId" TEXT,
  "variantId" TEXT,
  "qrCodeId" TEXT,
  "campaignId" TEXT,
  "bot" BOOLEAN NOT NULL DEFAULT false,
  "processedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClickEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AnalyticsAggregate" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "hour" TIMESTAMP(3) NOT NULL,
  "clicks" INTEGER NOT NULL DEFAULT 0,
  "failures" INTEGER NOT NULL DEFAULT 0,
  "bots" INTEGER NOT NULL DEFAULT 0,
  "qrClicks" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AnalyticsAggregate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "QRCode" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "configuration" JSONB NOT NULL,
  "archived" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "QRCode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Campaign" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "objective" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "startsAt" TIMESTAMP(3),
  "endsAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CampaignGoal" (
  "id" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "target" INTEGER,
  CONSTRAINT "CampaignGoal_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HealthCheck" (
  "linkId" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "intervalMinutes" INTEGER NOT NULL DEFAULT 60,
  "nextCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HealthCheck_pkey" PRIMARY KEY ("linkId")
);

CREATE TABLE "HealthCheckResult" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "httpStatus" INTEGER,
  "latencyMs" INTEGER NOT NULL,
  "error" TEXT,
  "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HealthCheckResult_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AbuseReport" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "details" TEXT NOT NULL,
  "reporterEmail" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AbuseReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SecurityEvent" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT,
  "userId" TEXT,
  "type" TEXT NOT NULL,
  "detail" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SecurityEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BlockedDomain" (
  "id" TEXT NOT NULL,
  "hostname" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlockedDomain_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ModerationAction" (
  "id" TEXT NOT NULL,
  "abuseReportId" TEXT,
  "linkId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ModerationAction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApprovalRequest" (
  "id" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "requestedBy" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApprovalRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApprovalDecision" (
  "id" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "decision" TEXT NOT NULL,
  "comment" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApprovalDecision_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiKey" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "prefix" TEXT NOT NULL,
  "keyHash" TEXT NOT NULL,
  "scopes" TEXT[] NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "lastUsedAt" TIMESTAMP(3),
  "dailyQuota" INTEGER NOT NULL DEFAULT 10000,
  "rateLimit" INTEGER NOT NULL DEFAULT 120,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ApiKey_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiUsage" (
  "id" TEXT NOT NULL,
  "keyId" TEXT NOT NULL,
  "day" TIMESTAMP(3) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ApiUsage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Webhook" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "encryptedSecret" TEXT NOT NULL,
  "events" TEXT[] NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Webhook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebhookDelivery" (
  "id" TEXT NOT NULL,
  "webhookId" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "httpStatus" INTEGER,
  "error" TEXT,
  "deliveredAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WebhookDelivery_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Notification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "workspaceId" TEXT,
  "category" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "href" TEXT,
  "dedupeKey" TEXT,
  "readAt" TIMESTAMP(3),
  "dismissedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resourceType" TEXT NOT NULL,
  "resourceId" TEXT NOT NULL,
  "before" JSONB,
  "after" JSONB,
  "outcome" TEXT NOT NULL DEFAULT 'SUCCESS',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SavedReport" (
  "id" TEXT NOT NULL,
  "workspaceId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "filters" JSONB NOT NULL,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SavedReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReportSchedule" (
  "id" TEXT NOT NULL,
  "reportId" TEXT NOT NULL,
  "recipient" TEXT NOT NULL,
  "intervalDays" INTEGER NOT NULL DEFAULT 7,
  "nextRunAt" TIMESTAMP(3) NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "ReportSchedule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SharedReport" (
  "id" TEXT NOT NULL,
  "reportId" TEXT NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SharedReport_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PlatformSettings" (
  "id" TEXT NOT NULL DEFAULT 'platform',
  "registrationEnabled" BOOLEAN NOT NULL DEFAULT true,
  "authRateLimit" INTEGER NOT NULL DEFAULT 10,
  "creationRateLimit" INTEGER NOT NULL DEFAULT 60,
  "apiRateLimit" INTEGER NOT NULL DEFAULT 120,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PlatformSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OutboxMessage" (
  "id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OutboxMessage_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LinkAccess" (
  "userId" TEXT NOT NULL,
  "linkId" TEXT NOT NULL,
  "accessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LinkAccess_pkey" PRIMARY KEY ("userId", "linkId")
);

CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

CREATE UNIQUE INDEX "User_pendingEmail_key" ON "User"("pendingEmail");

CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

CREATE INDEX "Session_userId_expiresAt_idx" ON "Session"("userId", "expiresAt");

CREATE UNIQUE INDEX "AccountToken_tokenHash_key" ON "AccountToken"("tokenHash");

CREATE INDEX "AccountToken_userId_kind_idx" ON "AccountToken"("userId", "kind");

CREATE UNIQUE INDEX "RecoveryCode_codeHash_key" ON "RecoveryCode"("codeHash");

CREATE UNIQUE INDEX "Workspace_slug_key" ON "Workspace"("slug");

CREATE UNIQUE INDEX "WorkspaceMember_workspaceId_userId_key" ON "WorkspaceMember"("workspaceId", "userId");

CREATE INDEX "WorkspaceMember_userId_idx" ON "WorkspaceMember"("userId");

CREATE UNIQUE INDEX "Invitation_tokenHash_key" ON "Invitation"("tokenHash");

CREATE INDEX "Invitation_workspaceId_status_idx" ON "Invitation"("workspaceId", "status");

CREATE UNIQUE INDEX "CustomDomain_hostname_key" ON "CustomDomain"("hostname");

CREATE UNIQUE INDEX "CustomDomain_verificationToken_key" ON "CustomDomain"("verificationToken");

CREATE INDEX "CustomDomain_workspaceId_idx" ON "CustomDomain"("workspaceId");

CREATE INDEX "Folder_workspaceId_parentId_idx" ON "Folder"("workspaceId", "parentId");

CREATE UNIQUE INDEX "Tag_workspaceId_name_key" ON "Tag"("workspaceId", "name");

CREATE UNIQUE INDEX "Link_domainId_code_key" ON "Link"("domainId", "code");

CREATE INDEX "Link_workspaceId_status_createdAt_idx" ON "Link"("workspaceId", "status", "createdAt");

CREATE INDEX "Link_workspaceId_folderId_idx" ON "Link"("workspaceId", "folderId");

CREATE INDEX "Link_workspaceId_campaignId_idx" ON "Link"("workspaceId", "campaignId");

CREATE INDEX "Link_expiresAt_status_idx" ON "Link"("expiresAt", "status");

CREATE INDEX "LinkRevision_linkId_createdAt_idx" ON "LinkRevision"("linkId", "createdAt");

CREATE UNIQUE INDEX "RedirectRule_linkId_priority_key" ON "RedirectRule"("linkId", "priority");

CREATE INDEX "Experiment_linkId_status_idx" ON "Experiment"("linkId", "status");

CREATE UNIQUE INDEX "ConversionEvent_workspaceId_eventKey_key" ON "ConversionEvent"("workspaceId", "eventKey");

CREATE INDEX "ConversionEvent_workspaceId_createdAt_idx" ON "ConversionEvent"("workspaceId", "createdAt");

CREATE INDEX "ClickEvent_workspaceId_createdAt_idx" ON "ClickEvent"("workspaceId", "createdAt");

CREATE INDEX "ClickEvent_linkId_createdAt_idx" ON "ClickEvent"("linkId", "createdAt");

CREATE INDEX "ClickEvent_workspaceId_visitorId_createdAt_idx" ON "ClickEvent"("workspaceId", "visitorId", "createdAt");

CREATE INDEX "ClickEvent_processedAt_createdAt_idx" ON "ClickEvent"("processedAt", "createdAt");

CREATE UNIQUE INDEX "AnalyticsAggregate_linkId_hour_key" ON "AnalyticsAggregate"("linkId", "hour");

CREATE INDEX "AnalyticsAggregate_workspaceId_hour_idx" ON "AnalyticsAggregate"("workspaceId", "hour");

CREATE INDEX "QRCode_linkId_idx" ON "QRCode"("linkId");

CREATE INDEX "Campaign_workspaceId_status_idx" ON "Campaign"("workspaceId", "status");

CREATE UNIQUE INDEX "CampaignGoal_campaignId_name_key" ON "CampaignGoal"("campaignId", "name");

CREATE INDEX "HealthCheckResult_linkId_checkedAt_idx" ON "HealthCheckResult"("linkId", "checkedAt");

CREATE INDEX "AbuseReport_status_createdAt_idx" ON "AbuseReport"("status", "createdAt");

CREATE INDEX "SecurityEvent_workspaceId_createdAt_idx" ON "SecurityEvent"("workspaceId", "createdAt");

CREATE INDEX "SecurityEvent_userId_createdAt_idx" ON "SecurityEvent"("userId", "createdAt");

CREATE UNIQUE INDEX "BlockedDomain_hostname_key" ON "BlockedDomain"("hostname");

CREATE INDEX "ApprovalRequest_linkId_status_idx" ON "ApprovalRequest"("linkId", "status");

CREATE UNIQUE INDEX "ApiKey_keyHash_key" ON "ApiKey"("keyHash");

CREATE INDEX "ApiKey_workspaceId_idx" ON "ApiKey"("workspaceId");

CREATE UNIQUE INDEX "ApiUsage_keyId_day_key" ON "ApiUsage"("keyId", "day");

CREATE INDEX "Webhook_workspaceId_idx" ON "Webhook"("workspaceId");

CREATE UNIQUE INDEX "WebhookDelivery_webhookId_eventId_key" ON "WebhookDelivery"("webhookId", "eventId");

CREATE UNIQUE INDEX "Notification_dedupeKey_key" ON "Notification"("dedupeKey");

CREATE INDEX "Notification_userId_readAt_createdAt_idx" ON "Notification"("userId", "readAt", "createdAt");

CREATE INDEX "AuditLog_workspaceId_createdAt_idx" ON "AuditLog"("workspaceId", "createdAt");

CREATE INDEX "AuditLog_workspaceId_action_idx" ON "AuditLog"("workspaceId", "action");

CREATE UNIQUE INDEX "SharedReport_tokenHash_key" ON "SharedReport"("tokenHash");

CREATE INDEX "OutboxMessage_completedAt_createdAt_idx" ON "OutboxMessage"("completedAt", "createdAt");

CREATE INDEX "LinkAccess_userId_accessedAt_idx" ON "LinkAccess"("userId", "accessedAt");

ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AccountToken" ADD CONSTRAINT "AccountToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TwoFactorCredential" ADD CONSTRAINT "TwoFactorCredential_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RecoveryCode" ADD CONSTRAINT "RecoveryCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Workspace" ADD CONSTRAINT "Workspace_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WorkspaceSettings" ADD CONSTRAINT "WorkspaceSettings_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Invitation" ADD CONSTRAINT "Invitation_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DomainVerification" ADD CONSTRAINT "DomainVerification_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "CustomDomain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Folder" ADD CONSTRAINT "Folder_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Folder" ADD CONSTRAINT "Folder_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Folder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Tag" ADD CONSTRAINT "Tag_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Link" ADD CONSTRAINT "Link_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Link" ADD CONSTRAINT "Link_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "CustomDomain"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Link" ADD CONSTRAINT "Link_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "Folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Link" ADD CONSTRAINT "Link_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "LinkTag" ADD CONSTRAINT "LinkTag_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LinkTag" ADD CONSTRAINT "LinkTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FavoriteLink" ADD CONSTRAINT "FavoriteLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FavoriteLink" ADD CONSTRAINT "FavoriteLink_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LinkRevision" ADD CONSTRAINT "LinkRevision_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "RedirectRule" ADD CONSTRAINT "RedirectRule_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Experiment" ADD CONSTRAINT "Experiment_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ExperimentVariant" ADD CONSTRAINT "ExperimentVariant_experimentId_fkey" FOREIGN KEY ("experimentId") REFERENCES "Experiment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ConversionEvent" ADD CONSTRAINT "ConversionEvent_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ConversionEvent" ADD CONSTRAINT "ConversionEvent_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "ExperimentVariant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClickEvent" ADD CONSTRAINT "ClickEvent_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AnalyticsAggregate" ADD CONSTRAINT "AnalyticsAggregate_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AnalyticsAggregate" ADD CONSTRAINT "AnalyticsAggregate_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "QRCode" ADD CONSTRAINT "QRCode_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CampaignGoal" ADD CONSTRAINT "CampaignGoal_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HealthCheck" ADD CONSTRAINT "HealthCheck_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "HealthCheckResult" ADD CONSTRAINT "HealthCheckResult_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AbuseReport" ADD CONSTRAINT "AbuseReport_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ModerationAction" ADD CONSTRAINT "ModerationAction_abuseReportId_fkey" FOREIGN KEY ("abuseReportId") REFERENCES "AbuseReport"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ModerationAction" ADD CONSTRAINT "ModerationAction_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ApprovalRequest" ADD CONSTRAINT "ApprovalRequest_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ApprovalDecision" ADD CONSTRAINT "ApprovalDecision_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ApprovalRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ApiUsage" ADD CONSTRAINT "ApiUsage_keyId_fkey" FOREIGN KEY ("keyId") REFERENCES "ApiKey"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Webhook" ADD CONSTRAINT "Webhook_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WebhookDelivery" ADD CONSTRAINT "WebhookDelivery_webhookId_fkey" FOREIGN KEY ("webhookId") REFERENCES "Webhook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SavedReport" ADD CONSTRAINT "SavedReport_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReportSchedule" ADD CONSTRAINT "ReportSchedule_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "SavedReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "SharedReport" ADD CONSTRAINT "SharedReport_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "SavedReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LinkAccess" ADD CONSTRAINT "LinkAccess_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LinkAccess" ADD CONSTRAINT "LinkAccess_linkId_fkey" FOREIGN KEY ("linkId") REFERENCES "Link"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Link" ADD CONSTRAINT "Link_click_limits_check" CHECK ("clickCount" >= 0 AND ("maxClicks" IS NULL OR "maxClicks" >= 1));
ALTER TABLE "Link" ADD CONSTRAINT "Link_dates_check" CHECK ("startsAt" IS NULL OR "expiresAt" IS NULL OR "startsAt" < "expiresAt");
ALTER TABLE "ExperimentVariant" ADD CONSTRAINT "ExperimentVariant_weight_check" CHECK (weight BETWEEN 0 AND 100);
ALTER TABLE "WorkspaceSettings" ADD CONSTRAINT "WorkspaceSettings_retention_check" CHECK ("retentionDays" BETWEEN 7 AND 730);
ALTER TABLE "ApiKey" ADD CONSTRAINT "ApiKey_quotas_check" CHECK ("dailyQuota" > 0 AND "rateLimit" > 0);
ALTER TABLE "CustomDomain" ADD CONSTRAINT "CustomDomain_owner_check" CHECK ((platform AND "workspaceId" IS NULL) OR (NOT platform AND "workspaceId" IS NOT NULL));
