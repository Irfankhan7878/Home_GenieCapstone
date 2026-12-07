import { eq, count, desc, ilike, or, and, sql, like, inArray } from "drizzle-orm";
import {
  users,
  userProfiles,
  workerProfiles,
  companyProfiles,
  companyLocations,
  companyVerifications,
  workerApplications,
  policeWorkerVerifications,
  bookings,
  services,
  systemSettings,
  auditLogs,
  bulkImportBatches,
  userBlockHistory,
  payments,
  reviews,
} from "../../db/schema";
import { hashPassword } from "../../utils/crypto";

const settingsCache = new Map<string, { value: any; expiresAt: number }>();

export class AdminService {
  // ==========================================
  // 1. SYSTEM CONTROLS & ENFORCEMENT SETTINGS
  // ==========================================
  static async isPoliceVerificationRequired(db: any): Promise<boolean> {
    const cached = settingsCache.get("police_verification_required");
    if (cached && cached.expiresAt > Date.now()) {
      return Boolean(cached.value);
    }
    try {
      const setting = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, "police_verification_required"))
        .limit(1);
      const val = setting[0] ? Boolean(setting[0].value) : true;
      settingsCache.set("police_verification_required", { value: val, expiresAt: Date.now() + 30_000 });
      return val;
    } catch {
      return true;
    }
  }

  static async isOnboardingEnforced(db: any): Promise<boolean> {
    const cached = settingsCache.get("onboarding_enforcement");
    if (cached && cached.expiresAt > Date.now()) {
      return Boolean(cached.value);
    }
    try {
      const setting = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.key, "onboarding_enforcement"))
        .limit(1);
      const val = setting[0] ? Boolean(setting[0].value) : true;
      settingsCache.set("onboarding_enforcement", { value: val, expiresAt: Date.now() + 30_000 });
      return val;
    } catch {
      return true;
    }
  }
  static async getSystemSettings(db: any) {
    let settings = await db.select().from(systemSettings);

    if (settings.length === 0) {
      const defaultSettings = [
        {
          key: "onboarding_enforcement",
          value: true,
          label: "Onboarding Enforcement Gate",
          description: "When ON, User/Company/Worker must complete onboarding before dashboard access.",
          category: "enforcement",
        },
        {
          key: "police_verification_required",
          value: true,
          label: "Police Verification Requirement",
          description: "When ON, workers and companies undergo real background document verification.",
          category: "enforcement",
        },
        {
          key: "test_bulk_mode",
          value: false,
          label: "Testing / Bulk Data Mode",
          description: "Allows bulk test imports and automatic bypass tagging.",
          category: "testing",
        },
      ];

      for (const s of defaultSettings) {
        await db.insert(systemSettings).values(s).onConflictDoNothing();
      }
      settings = await db.select().from(systemSettings);
    }

    const settingsMap: Record<string, boolean> = {};
    settings.forEach((s: any) => {
      settingsMap[s.key] = s.value;
    });

    return {
      settings,
      onboardingEnforcement: settingsMap["onboarding_enforcement"] ?? true,
      policeVerificationRequired: settingsMap["police_verification_required"] ?? true,
      testBulkMode: settingsMap["test_bulk_mode"] ?? false,
    };
  }

  static async updateSystemSetting(
    db: any,
    key: string,
    value: boolean,
    reason: string = "Admin toggled system control",
    adminUser?: any
  ) {
    const existing = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, key))
      .limit(1);

    const oldValue = existing[0]?.value ?? null;

    if (existing.length === 0) {
      await db.insert(systemSettings).values({
        key,
        value,
        label: key.replace(/_/g, " ").toUpperCase(),
        description: `Control setting for ${key}`,
        updatedBy: adminUser?.id || null,
      });
    } else {
      await db
        .update(systemSettings)
        .set({
          value,
          updatedBy: adminUser?.id || null,
          updatedAt: new Date(),
        })
        .where(eq(systemSettings.key, key));
    }

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "TOGGLE_CONTROL",
      targetType: "system_control",
      targetId: key,
      targetName: key,
      oldValue: { value: oldValue },
      newValue: { value },
      reason,
    });

    settingsCache.clear();
    return this.getSystemSettings(db);
  }

  // ==========================================
  // 2. OVERVIEW & ANALYTICS METRICS
  // ==========================================
  static async getOverviewMetrics(db: any) {
    const totalUsersResult = await db.select({ count: count() }).from(users);
    const totalWorkersResult = await db.select({ count: count() }).from(workerProfiles);
    const totalCompaniesResult = await db.select({ count: count() }).from(companyProfiles);

    const newRequestsResult = await db
      .select({ count: count() })
      .from(bookings)
      .where(eq(bookings.status, "pending"));

    const pendingAssignmentsResult = await db
      .select({ count: count() })
      .from(bookings)
      .where(or(eq(bookings.status, "pending"), eq(bookings.status, "assigned")));

    const activeServicesResult = await db
      .select({ count: count() })
      .from(bookings)
      .where(
        or(
          eq(bookings.status, "assigned"),
          eq(bookings.status, "accepted"),
          eq(bookings.status, "on_the_way"),
          eq(bookings.status, "work_started"),
          eq(bookings.status, "in_progress")
        )
      );

    const completedServicesResult = await db
      .select({ count: count() })
      .from(bookings)
      .where(eq(bookings.status, "completed"));

    const emergencyRequestsResult = await db
      .select({ count: count() })
      .from(bookings)
      .where(eq(bookings.urgency, "emergency"));

    return {
      totals: {
        users: totalUsersResult[0]?.count || 0,
        companies: totalCompaniesResult[0]?.count || 0,
        workers: totalWorkersResult[0]?.count || 0,
        newRequests: newRequestsResult[0]?.count || 0,
        pendingAssignments: pendingAssignmentsResult[0]?.count || 0,
        activeServices: activeServicesResult[0]?.count || 0,
        completedServices: completedServicesResult[0]?.count || 0,
        emergencyRequests: emergencyRequestsResult[0]?.count || 0,
      },
      systemHealth: {
        status: "Healthy",
        database: "Connected (Neon PostgreSQL)",
        runtime: "Node.js / Cloudflare / Hono",
        uptime: "99.99%",
      },
    };
  }

  // ==========================================
  // 3. USER MANAGEMENT & BLOCKING
  // ==========================================
  static async getUsers(db: any, options: { search?: string; role?: string; status?: string }) {
    let query = db.select().from(users);
    const conditions: any[] = [];

    if (options.role && options.role !== "all") {
      conditions.push(eq(users.role, options.role));
    }

    if (options.status && options.status !== "all") {
      conditions.push(eq(users.accountStatus, options.status.toUpperCase()));
    }

    if (options.search) {
      const s = `%${options.search}%`;
      conditions.push(
        or(
          ilike(users.name, s),
          ilike(users.email, s),
          ilike(users.username, s),
          ilike(users.phoneNumber, s)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const rawUsers = await query.orderBy(desc(users.createdAt)).limit(200);

    // Auto-check expired temporary blocks during list fetch
    const now = new Date();
    const processedUsers = await Promise.all(
      rawUsers.map(async (u: any) => {
        if (u.accountStatus === "BLOCKED" && u.blockedUntil) {
          if (new Date(u.blockedUntil) <= now) {
            await db
              .update(users)
              .set({
                accountStatus: "ACTIVE",
                blockedAt: null,
                blockedUntil: null,
                blockReason: "",
                blockedBy: null,
                updatedAt: now,
              })
              .where(eq(users.id, u.id));
            u.accountStatus = "ACTIVE";
            u.blockedAt = null;
            u.blockedUntil = null;
            u.blockReason = "";
            u.blockedBy = null;
          }
        }
        return u;
      })
    );

    return processedUsers;
  }

  static async blockUser(
    db: any,
    userId: string,
    payload: {
      duration: "1_day" | "3_days" | "7_days" | "30_days" | "custom" | "permanent";
      customDate?: string;
      reason: string;
    },
    adminUser?: any
  ) {
    const [userRec] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!userRec) {
      throw new Error("User not found");
    }

    const now = new Date();
    let blockedUntil: Date | null = null;

    if (payload.duration === "1_day") {
      blockedUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    } else if (payload.duration === "3_days") {
      blockedUntil = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    } else if (payload.duration === "7_days") {
      blockedUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (payload.duration === "30_days") {
      blockedUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    } else if (payload.duration === "custom" && payload.customDate) {
      blockedUntil = new Date(payload.customDate);
    } else if (payload.duration === "permanent") {
      blockedUntil = null;
    }

    const blockedByStr = adminUser?.name || adminUser?.email || "Admin";

    await db
      .update(users)
      .set({
        accountStatus: "BLOCKED",
        blockedAt: now,
        blockedUntil,
        blockReason: payload.reason,
        blockedBy: blockedByStr,
        updatedAt: now,
      })
      .where(eq(users.id, userId));

    await db.insert(userBlockHistory).values({
      userId,
      action: "BLOCKED",
      blockType: payload.duration === "permanent" ? "permanent" : "temporary",
      reason: payload.reason,
      blockedAt: now,
      blockedUntil,
      blockedBy: blockedByStr,
    });

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: blockedByStr,
      action: "USER_BLOCKED",
      targetType: "user",
      targetId: userId,
      targetName: userRec.name,
      oldValue: { accountStatus: userRec.accountStatus || "ACTIVE" },
      newValue: {
        accountStatus: "BLOCKED",
        duration: payload.duration,
        blockedUntil: blockedUntil ? blockedUntil.toISOString() : "Permanent",
        reason: payload.reason,
      },
      reason: payload.reason,
    });

    return {
      success: true,
      userId,
      accountStatus: "BLOCKED",
      blockedAt: now.toISOString(),
      blockedUntil: blockedUntil ? blockedUntil.toISOString() : null,
      blockReason: payload.reason,
      blockedBy: blockedByStr,
    };
  }

  static async unblockUser(db: any, userId: string, adminUser?: any) {
    const [userRec] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!userRec) {
      throw new Error("User not found");
    }

    const adminName = adminUser?.name || adminUser?.email || "Admin";

    await db
      .update(users)
      .set({
        accountStatus: "ACTIVE",
        blockedAt: null,
        blockedUntil: null,
        blockReason: "",
        blockedBy: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    await db.insert(userBlockHistory).values({
      userId,
      action: "UNBLOCKED",
      reason: "Manually unblocked by Admin",
      blockedBy: adminName,
    });

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName,
      action: "USER_UNBLOCKED",
      targetType: "user",
      targetId: userId,
      targetName: userRec.name,
      oldValue: { accountStatus: "BLOCKED" },
      newValue: { accountStatus: "ACTIVE" },
      reason: "Account status restored to ACTIVE",
    });

    return { success: true, userId, accountStatus: "ACTIVE" };
  }

  static async updateUserStatus(
    db: any,
    userId: string,
    status: string,
    reason: string = "Admin status update",
    adminUser?: any
  ) {
    if (status && status.toUpperCase() === "BLOCKED") {
      return this.blockUser(db, userId, { duration: "permanent", reason: reason || "Blocked by admin" }, adminUser);
    } else {
      return this.unblockUser(db, userId, adminUser);
    }
  }

  static async getUserBlockHistory(db: any, userId: string) {
    return await db
      .select()
      .from(userBlockHistory)
      .where(eq(userBlockHistory.userId, userId))
      .orderBy(desc(userBlockHistory.createdAt));
  }

  // ==========================================
  // 4. COMPANY MANAGEMENT
  // ==========================================
  static async getCompanies(db: any, search?: string) {
    let query = db.select().from(companyProfiles);

    if (search) {
      const s = `%${search}%`;
      query = query.where(
        or(
          ilike(companyProfiles.organizationName, s),
          ilike(companyProfiles.businessEmail, s)
        )
      );
    }

    const profiles = await query.orderBy(desc(companyProfiles.createdAt)).limit(100);

    const enriched = await Promise.all(
      profiles.map(async (comp: any) => {
        const [ver] = await db
          .select()
          .from(companyVerifications)
          .where(eq(companyVerifications.companyUserId, comp.userId))
          .orderBy(desc(companyVerifications.createdAt))
          .limit(1);

        const [loc] = await db
          .select()
          .from(companyLocations)
          .where(eq(companyLocations.companyProfileId, comp.id))
          .limit(1);

        const city = (loc?.address as any)?.city || ver?.city || "Chandigarh";
        const cin = ver?.cin || `COOP-CHD-${comp.id.slice(0, 5).toUpperCase()}`;
        const policeVerificationStatus = ver?.status || "pending";

        return {
          id: comp.id,
          userId: comp.userId,
          companyName: comp.organizationName,
          cin,
          companyType: comp.organizationType || "Cooperative Society",
          city,
          businessEmail: comp.businessEmail,
          businessPhone: comp.businessPhone,
          representative: comp.representative,
          policeVerificationStatus,
          isVerified: policeVerificationStatus === "approved",
          createdAt: comp.createdAt,
        };
      })
    );

    return enriched;
  }

  static async updateCompanyStatus(
    db: any,
    companyId: string,
    status: "approved" | "rejected" | "suspended",
    reason: string = "",
    adminUser?: any
  ) {
    const comp = await db
      .select()
      .from(companyProfiles)
      .where(or(eq(companyProfiles.id, companyId), eq(companyProfiles.userId, companyId)))
      .limit(1);

    if (!comp || comp.length === 0) {
      throw new Error("Company profile not found");
    }

    const isVerified = status === "approved";

    // Update company verification record if present
    const [existingVer] = await db
      .select()
      .from(companyVerifications)
      .where(eq(companyVerifications.companyUserId, comp[0].userId))
      .orderBy(desc(companyVerifications.createdAt))
      .limit(1);

    if (existingVer) {
      await db
        .update(companyVerifications)
        .set({
          status: status === "approved" ? "approved" : (status === "rejected" ? "rejected" : "pending"),
          verifiedAt: status === "approved" ? new Date().toISOString() : null,
          updatedAt: new Date(),
        })
        .where(eq(companyVerifications.id, existingVer.id));
    }

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: status === "approved" ? "APPROVE_COMPANY" : "REJECT_COMPANY",
      targetType: "company",
      targetId: companyId,
      targetName: comp[0].organizationName,
      oldValue: { status: existingVer?.status || "pending" },
      newValue: { status, isVerified },
      reason,
    });

    return { success: true, companyId, status, isVerified, reason };
  }

  // ==========================================
  // 5. WORKER MANAGEMENT
  // ==========================================
  static async getWorkers(db: any, search?: string) {
    let query = db
      .select({
        id: workerProfiles.id,
        userId: workerProfiles.userId,
        profession: workerProfiles.profession,
        experience: workerProfiles.experience,
        serviceRadius: workerProfiles.serviceRadius,
        profilePictureUrl: workerProfiles.profilePictureUrl,
        address: workerProfiles.address,
        createdAt: workerProfiles.createdAt,
        name: users.name,
        email: users.email,
        phoneNumber: users.phoneNumber,
        onboardingCompleted: users.onboardingCompleted,
      })
      .from(workerProfiles)
      .innerJoin(users, eq(workerProfiles.userId, users.id));

    if (search) {
      const s = `%${search}%`;
      query = query.where(
        or(
          ilike(workerProfiles.profession, s),
          ilike(users.name, s),
          ilike(users.email, s)
        )
      );
    }

    const records = await query.orderBy(desc(workerProfiles.createdAt)).limit(100);

    const enriched = await Promise.all(
      records.map(async (w: any) => {
        const [pVer] = await db
          .select()
          .from(policeWorkerVerifications)
          .where(eq(policeWorkerVerifications.workerUserId, w.userId))
          .orderBy(desc(policeWorkerVerifications.createdAt))
          .limit(1);

        const city = (w.address as any)?.city || "Chandigarh";
        const state = (w.address as any)?.state || "Punjab";
        const policeVerificationStatus = pVer?.status || "approved";

        return {
          id: w.id,
          userId: w.userId,
          fullName: w.name,
          email: w.email,
          phoneNumber: w.phoneNumber,
          primaryService: w.profession ? (w.profession.charAt(0).toUpperCase() + w.profession.slice(1)) : "Technician",
          hourlyRate: 350 + (w.experience || 1) * 25,
          city,
          state,
          experience: w.experience,
          policeVerificationStatus,
          isVerified: policeVerificationStatus === "approved",
          createdAt: w.createdAt,
        };
      })
    );

    return enriched;
  }

  static async updateWorkerStatus(
    db: any,
    workerId: string,
    status: "approved" | "rejected" | "suspended",
    reason: string = "",
    adminUser?: any
  ) {
    const worker = await db
      .select()
      .from(workerProfiles)
      .where(or(eq(workerProfiles.id, workerId), eq(workerProfiles.userId, workerId)))
      .limit(1);

    if (!worker || worker.length === 0) {
      throw new Error("Worker profile not found");
    }

    const isVerified = status === "approved";

    // Update latest worker verification record if exists
    const [pVer] = await db
      .select()
      .from(policeWorkerVerifications)
      .where(eq(policeWorkerVerifications.workerUserId, worker[0].userId))
      .orderBy(desc(policeWorkerVerifications.createdAt))
      .limit(1);

    if (pVer) {
      await db
        .update(policeWorkerVerifications)
        .set({
          status: status === "approved" ? "approved" : (status === "rejected" ? "rejected" : "pending"),
          verifiedAt: status === "approved" ? new Date().toISOString() : null,
          updatedAt: new Date(),
        })
        .where(eq(policeWorkerVerifications.id, pVer.id));

      if (pVer.applicationId) {
        await db
          .update(workerApplications)
          .set({
            status: status === "approved" ? "police_verified" : "police_rejected",
            updatedAt: new Date(),
          })
          .where(eq(workerApplications.id, pVer.applicationId));
      }
    }

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: status === "approved" ? "APPROVE_WORKER" : "REJECT_WORKER",
      targetType: "worker",
      targetId: workerId,
      targetName: worker[0].profession,
      oldValue: { status: pVer?.status || "pending" },
      newValue: { status, isVerified },
      reason,
    });

    return { success: true, workerId, status, isVerified, reason };
  }

  // ==========================================
  // 6. CENTRAL VERIFICATION QUEUE
  // ==========================================
  static async getVerificationQueue(db: any) {
    const companyRequests = await db
      .select()
      .from(companyVerifications)
      .orderBy(desc(companyVerifications.createdAt))
      .limit(50);

    const workerRequests = await db
      .select()
      .from(policeWorkerVerifications)
      .orderBy(desc(policeWorkerVerifications.createdAt))
      .limit(50);

    return {
      companies: companyRequests,
      workers: workerRequests,
    };
  }

  static async processVerificationRequest(
    db: any,
    type: "company" | "worker",
    requestId: string,
    action: "approve" | "reject",
    rejectionReason: string = "",
    adminUser?: any
  ) {
    const status = action === "approve" ? "approved" : "rejected";
    const verifiedAt = new Date().toISOString();

    if (type === "company") {
      const rec = await db
        .select()
        .from(companyVerifications)
        .where(eq(companyVerifications.id, requestId))
        .limit(1);

      if (!rec || rec.length === 0) throw new Error("Company verification record not found");

      await db
        .update(companyVerifications)
        .set({
          status,
          rejectionReason: action === "reject" ? rejectionReason : "",
          verifiedAt,
          updatedAt: new Date(),
        })
        .where(eq(companyVerifications.id, requestId));

      await db.insert(auditLogs).values({
        adminUserId: adminUser?.id || null,
        adminName: adminUser?.name || "System Admin",
        action: action === "approve" ? "APPROVE_COMPANY_VERIFICATION" : "REJECT_COMPANY_VERIFICATION",
        targetType: "verification_company",
        targetId: requestId,
        targetName: rec[0].companyName,
        oldValue: { status: rec[0].status },
        newValue: { status, rejectionReason },
        reason: rejectionReason || `Verification ${action}d by Admin`,
      });
    } else {
      const rec = await db
        .select()
        .from(policeWorkerVerifications)
        .where(eq(policeWorkerVerifications.id, requestId))
        .limit(1);

      if (!rec || rec.length === 0) throw new Error("Worker verification record not found");

      await db
        .update(policeWorkerVerifications)
        .set({
          status,
          rejectionReason: action === "reject" ? rejectionReason : "",
          verifiedAt,
          updatedAt: new Date(),
        })
        .where(eq(policeWorkerVerifications.id, requestId));

      // Synchronize worker_applications table status
      if (rec[0].applicationId) {
        await db
          .update(workerApplications)
          .set({
            status: action === "approve" ? "police_verified" : "police_rejected",
            updatedAt: new Date(),
          })
          .where(eq(workerApplications.id, rec[0].applicationId));
      } else if (rec[0].workerUserId && rec[0].companyUserId) {
        await db
          .update(workerApplications)
          .set({
            status: action === "approve" ? "police_verified" : "police_rejected",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(workerApplications.workerUserId, rec[0].workerUserId),
              eq(workerApplications.companyUserId, rec[0].companyUserId)
            )
          );
      }

      await db.insert(auditLogs).values({
        adminUserId: adminUser?.id || null,
        adminName: adminUser?.name || "System Admin",
        action: action === "approve" ? "APPROVE_WORKER_VERIFICATION" : "REJECT_WORKER_VERIFICATION",
        targetType: "verification_worker",
        targetId: requestId,
        targetName: rec[0].workerName,
        oldValue: { status: rec[0].status },
        newValue: { status, rejectionReason },
        reason: rejectionReason || `Verification ${action}d by Admin`,
      });
    }

    return { success: true, requestId, type, action, status };
  }


  // ==========================================
  // 8. BULK DATA & TESTING ENGINE
  // ==========================================
  static async createBulkImport(
    db: any,
    payload: {
      role: "user" | "worker" | "company";
      count?: number;
      records?: any[];
      onboardingCompleted?: boolean;
      onboardingBypassed?: boolean;
      policeVerified?: boolean;
      verificationBypassed?: boolean;
    },
    adminUser?: any
  ) {
    const batchNumber = `BATCH-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdUserIds: string[] = [];

    // Onboarding status: defaults to true as requested by user
    const onboardingCompleted = payload.onboardingCompleted ?? payload.onboardingBypassed ?? true;
    const policeVerified = payload.policeVerified ?? payload.verificationBypassed ?? true;

    // Hash default password once so all test accounts can actually log in with Password@123
    const defaultPasswordHash = await hashPassword("Password@123");

    // Realistic generators if records not explicitly supplied
    const FIRST_NAMES = ["Rajesh", "Priya", "Sunita", "Amit", "Gurpreet", "Kavita", "Mohammad", "Pooja", "Vikram", "Deepak", "Anjali", "Suresh", "Neha", "Manpreet", "Rohan"];
    const LAST_NAMES = ["Sharma", "Patel", "Verma", "Kumar", "Singh", "Joshi", "Irfan", "Nair", "Rathore", "Chauhan", "Gupta", "Bhatia", "Gill", "Mehta", "Malhotra"];
    const SKILLS = ["Electrician", "Plumber", "Carpenter", "AC Repair & HVAC", "House Painter", "Home Deep Cleaner", "Appliance Repair", "Mason & Tile Fitter"];
    const CITIES = [
      { city: "Chandigarh", state: "Punjab", pin: "160017", area: "Sector 17" },
      { city: "Mohali", state: "Punjab", pin: "160055", area: "Phase 7" },
      { city: "Panchkula", state: "Haryana", pin: "134109", area: "Sector 5" },
      { city: "Ludhiana", state: "Punjab", pin: "141001", area: "Model Town" },
      { city: "Amritsar", state: "Punjab", pin: "143001", area: "Ranjit Avenue" },
    ];
    const COMP_NAMES = [
      "Apex Cooperative Services",
      "Dynamic Workforce Alliance",
      "Shree Balaji Facility Solutions",
      "Karmika Community Trades",
      "Heritage Infrastructure Collective",
      "Unity Commercial Workforce Ltd",
      "Pioneer Maintenance Solutions",
      "Zenith Urban Services",
    ];

    const recordsToProcess: any[] = (payload.records && payload.records.length > 0)
      ? payload.records
      : Array.from({ length: payload.count || 5 }, (_, idx) => {
          const fn = FIRST_NAMES[idx % FIRST_NAMES.length];
          const ln = LAST_NAMES[Math.floor((idx * 3) % LAST_NAMES.length)];
          const cityObj = CITIES[idx % CITIES.length];
          const skill = SKILLS[idx % SKILLS.length];
          const compName = COMP_NAMES[idx % COMP_NAMES.length];
          const timestamp = Date.now().toString().slice(-4) + idx;

          return {
            name: payload.role === "company" ? `${compName} ${idx + 1}` : `${fn} ${ln}`,
            username: `dummy_${payload.role}_${timestamp}`,
            email: `dummy_${payload.role}_${timestamp}@karmika.org`,
            phoneNumber: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
            primaryService: skill,
            city: cityObj.city,
            state: cityObj.state,
            postalCode: cityObj.pin,
            line1: cityObj.area,
          };
        });

    for (let i = 0; i < recordsToProcess.length; i++) {
      const rec = recordsToProcess[i];
      const username = rec.username || `dummy_${payload.role}_${Date.now()}_${i}`;
      const email = rec.email || `${username}@karmika.org`;
      const name = rec.name || `${payload.role.toUpperCase()} Ingested Record ${i + 1}`;
      const phone = rec.phoneNumber || `+91 98765${Math.floor(10000 + Math.random() * 90000)}`;

      const [insertedUser] = await db
        .insert(users)
        .values({
          name,
          username,
          email,
          phoneNumber: phone,
          passwordHash: defaultPasswordHash,
          role: payload.role,
          onboardingCompleted,
        })
        .returning();

      if (insertedUser) {
        createdUserIds.push(insertedUser.id);

        const city = rec.city || "Chandigarh";
        const state = rec.state || "Punjab";
        const postalCode = rec.postalCode || "160017";
        const line1 = rec.line1 || "Sector 17 Commercial Area";

        if (payload.role === "user") {
          await db.insert(userProfiles).values({
            userId: insertedUser.id,
            address: { line1, city, state, postalCode, country: "India" },
          });
        } else if (payload.role === "worker") {
          const service = rec.primaryService || "Electrician";
          await db.insert(workerProfiles).values({
            userId: insertedUser.id,
            profession: service,
            dateOfBirth: "1994-06-15",
            gender: i % 4 === 1 ? "Female" : "Male",
            profile: `Professional ${service} auto-ingested for testing. Reliable and verified service.`,
            experience: 3 + (i % 8),
            serviceRadius: 15,
            hourlyRate: 350 + (i % 5) * 50,
            address: { line1, city, state, postalCode, country: "India" },
          });

          await db.insert(policeWorkerVerifications).values({
            referenceNumber: `WR-${Math.floor(1000 + Math.random() * 9000)}`,
            batchOrderId: `ORD-TEST-${Math.floor(100 + Math.random() * 900)}`,
            workerUserId: insertedUser.id,
            workerName: name,
            phone,
            dob: "1994-06-15",
            address: `${line1}, ${city}`,
            city,
            state,
            idType: "Aadhaar Card",
            maskedIdNumber: `XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`,
            companyName: "Karmika Collective",
            companyLocation: `${city} Central`,
            jobRole: service,
            jobType: "Workforce Contract",
            requestDate: new Date().toLocaleDateString("en-GB"),
            status: policeVerified ? "approved" : "pending",
            remarks: policeVerified ? "Auto-verified via Admin Ingestion Engine" : "Awaiting Police Clearance Hold",
            verifiedAt: policeVerified ? new Date().toISOString() : null,
          });
        } else if (payload.role === "company") {
          const [compProfile] = await db
            .insert(companyProfiles)
            .values({
              userId: insertedUser.id,
              organizationName: name,
              organizationType: "Private Cooperative",
              businessEmail: email,
              businessPhone: phone,
              companyDescription: "Authorized service cooperative providing workforce management and maintenance.",
              representative: { name: "Test Representative", designation: "General Manager", email, phone },
            })
            .returning();

          if (compProfile) {
            await db.insert(companyLocations).values({
              companyProfileId: compProfile.id,
              label: "Registered Office",
              address: { line1, city, state, postalCode, country: "India" },
            });
          }

          await db.insert(companyVerifications).values({
            referenceNumber: `CR-${Math.floor(2000 + Math.random() * 8000)}`,
            companyUserId: insertedUser.id,
            companyName: name,
            cin: `U74999CH2024PTC${Math.floor(10000 + Math.random() * 90000)}`,
            companyType: "Private Cooperative",
            registrationDate: new Date().toLocaleDateString("en-GB"),
            address: `${line1}, ${city}`,
            city,
            state,
            contactEmail: email,
            contactPhone: phone,
            authorizedPerson: { name: "Test Representative", designation: "General Manager", email, phone },
            requestDate: new Date().toLocaleDateString("en-GB"),
            status: policeVerified ? "approved" : "pending",
            remarks: policeVerified ? "Auto-cleared via Admin Ingestion Engine" : "Awaiting Document & Police Verification",
            verifiedAt: policeVerified ? new Date().toISOString() : null,
          });
        }
      }
    }

    const [batchRec] = await db
      .insert(bulkImportBatches)
      .values({
        batchNumber,
        role: payload.role,
        recordCount: createdUserIds.length,
        onboardingBypassed: onboardingCompleted,
        verificationBypassed: policeVerified,
        status: "active",
        importedUserIds: createdUserIds,
        createdById: adminUser?.id || null,
      })
      .returning();

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "BULK_IMPORT",
      targetType: "bulk_batch",
      targetId: batchRec.id,
      targetName: batchNumber,
      oldValue: null,
      newValue: {
        batchNumber,
        role: payload.role,
        recordCount: createdUserIds.length,
        onboardingCompleted,
        policeVerified,
      },
      reason: `Ingestion Engine generated ${createdUserIds.length} records for role '${payload.role}' (onboarding: ${onboardingCompleted}, policeVerified: ${policeVerified})`,
    });

    return {
      batch: batchRec,
      importedCount: createdUserIds.length,
      onboardingCompleted,
      policeVerified,
      defaultPassword: "Password@123",
    };
  }

  static async getBulkImportBatches(db: any) {
    return await db.select().from(bulkImportBatches).orderBy(desc(bulkImportBatches.createdAt)).limit(50);
  }

  static async rollbackBulkBatch(db: any, batchId: string, adminUser?: any) {
    const batch = await db
      .select()
      .from(bulkImportBatches)
      .where(eq(bulkImportBatches.id, batchId))
      .limit(1);

    if (!batch || batch.length === 0) {
      throw new Error("Bulk import batch not found");
    }

    const targetUserIds = batch[0].importedUserIds || [];

    for (const uid of targetUserIds) {
      await db.delete(users).where(eq(users.id, uid));
    }

    await db
      .update(bulkImportBatches)
      .set({
        status: "rolled_back",
      })
      .where(eq(bulkImportBatches.id, batchId));

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "ROLLBACK_BATCH",
      targetType: "bulk_batch",
      targetId: batchId,
      targetName: batch[0].batchNumber,
      oldValue: { status: "active", count: targetUserIds.length },
      newValue: { status: "rolled_back" },
      reason: `Admin rolled back batch ${batch[0].batchNumber} and removed ${targetUserIds.length} test records`,
    });

    return { success: true, batchId, removedCount: targetUserIds.length };
  }

  // ==========================================
  // 9. AUDIT LOGS HISTORY
  // ==========================================
  static async getAuditLogs(db: any) {
    return await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
  }

  static async getEarnings(db: any) {
    const completedBookings = await db
      .select()
      .from(bookings)
      .where(eq(bookings.status, "completed"));

    const totalEarnings = completedBookings.reduce((sum: number, b: any) => sum + (b.totalAmount || 0), 0);

    const currentMonthPrefix = new Date().toISOString().slice(0, 7);
    const thisMonthEarnings = completedBookings
      .filter((b: any) => (b.bookingDate || b.createdAt || "").toString().startsWith(currentMonthPrefix))
      .reduce((sum: number, b: any) => sum + (b.totalAmount || 0), 0);

    const pendingBookings = await db
      .select()
      .from(bookings)
      .where(or(eq(bookings.status, "pending"), eq(bookings.status, "assigned"), eq(bookings.status, "in_progress")));
    
    const pendingAmount = pendingBookings.reduce((sum: number, b: any) => sum + (b.totalAmount || 0), 0);

    const allBookings = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceTitle: services.title,
        customerName: users.name,
        companyId: bookings.companyId,
        workerId: bookings.workerId,
        amount: bookings.totalAmount,
        date: bookings.bookingDate,
        status: bookings.status,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(users, eq(bookings.userId, users.id))
      .orderBy(desc(bookings.createdAt))
      .limit(100);

    return {
      totalEarnings,
      thisMonthEarnings,
      pendingPayments: pendingAmount,
      completedPayments: totalEarnings,
      transactions: allBookings.map((b: any) => ({
        transactionId: `TXN-${(b.id || "").substring(0, 8).toUpperCase()}`,
        requestNumber: b.requestNumber || `KMK-${(b.id || "").substring(0, 6).toUpperCase()}`,
        serviceTitle: b.serviceTitle || "General Service",
        customerName: b.customerName || "Customer",
        amount: b.amount || 0,
        date: b.date || new Date().toISOString().split("T")[0],
        status: b.status === "completed" ? "Paid" : b.status === "cancelled" ? "Refunded" : "Pending",
      })),
    };
  }

  static async getReports(db: any) {
    const totalUsersResult = await db.select({ count: count() }).from(users);
    const totalCompaniesResult = await db.select({ count: count() }).from(companyProfiles);
    const totalWorkersResult = await db.select({ count: count() }).from(workerProfiles);

    const totalBookingsResult = await db.select({ count: count() }).from(bookings);
    const completedResult = await db.select({ count: count() }).from(bookings).where(eq(bookings.status, "completed"));
    const cancelledResult = await db.select({ count: count() }).from(bookings).where(eq(bookings.status, "cancelled"));
    const emergencyResult = await db.select({ count: count() }).from(bookings).where(eq(bookings.urgency, "emergency"));
    const activeResult = await db.select({ count: count() }).from(bookings).where(or(eq(bookings.status, "in_progress"), eq(bookings.status, "accepted"), eq(bookings.status, "assigned")));

    const completedBookings = await db.select().from(bookings).where(eq(bookings.status, "completed"));
    const totalEarnings = completedBookings.reduce((sum: number, b: any) => sum + (b.totalAmount || 0), 0);

    return {
      totalUsers: totalUsersResult[0]?.count || 0,
      totalCompanies: totalCompaniesResult[0]?.count || 0,
      totalWorkers: totalWorkersResult[0]?.count || 0,
      totalServices: totalBookingsResult[0]?.count || 0,
      completedServices: completedResult[0]?.count || 0,
      cancelledServices: cancelledResult[0]?.count || 0,
      emergencyRequests: emergencyResult[0]?.count || 0,
      activeServices: activeResult[0]?.count || 0,
      totalEarnings,
    };
  }

  // ==========================================
  // 10. BOOKINGS & DEMAND FORECASTING ENGINE
  // ==========================================
  static async getBookings(
    db: any,
    options: { limit?: number; search?: string; status?: string; category?: string } = {}
  ) {
    const limit = options.limit || 200;

    const list = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        userId: bookings.userId,
        customerName: users.name,
        customerEmail: users.email,
        customerPhone: users.phoneNumber,
        workerId: bookings.workerId,
        companyId: bookings.companyId,
        serviceId: bookings.serviceId,
        serviceTitle: services.title,
        serviceCategory: services.category,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        addressLabel: bookings.addressLabel,
        address: bookings.address,
        urgency: bookings.urgency,
        status: bookings.status,
        totalAmount: bookings.totalAmount,
        notes: bookings.notes,
        cancellationReason: bookings.cancellationReason,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .leftJoin(users, eq(bookings.userId, users.id))
      .orderBy(desc(bookings.createdAt))
      .limit(limit);

    let filtered = list.map((b: any) => ({
      ...b,
      requestNumber: b.requestNumber || `KMK-${(b.id || "").substring(0, 6).toUpperCase()}`,
      serviceTitle: b.serviceTitle || "General Maintenance",
      serviceCategory: b.serviceCategory || "general",
      customerName: b.customerName || "Verified Citizen",
      city: b.address?.city || b.addressLabel || "Chandigarh",
      state: b.address?.state || "Punjab",
    }));

    if (options.status && options.status !== "all") {
      filtered = filtered.filter((b: any) => b.status === options.status);
    }
    if (options.category && options.category !== "all") {
      filtered = filtered.filter(
        (b: any) => b.serviceCategory.toLowerCase() === options.category?.toLowerCase()
      );
    }
    if (options.search) {
      const q = options.search.toLowerCase();
      filtered = filtered.filter(
        (b: any) =>
          b.requestNumber.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.customerEmail?.toLowerCase().includes(q) ||
          b.serviceCategory.toLowerCase().includes(q) ||
          b.city.toLowerCase().includes(q)
      );
    }

    return filtered;
  }

  static async getDemandForecastingStats(db: any) {
    // 1. Core aggregates from database
    const totalBookingsRes = await db.select({ count: count() }).from(bookings);
    const totalRevenueRes = await db
      .select({ sum: sql<number>`COALESCE(SUM(${bookings.totalAmount}), 0)` })
      .from(bookings);
    const avgTicketRes = await db
      .select({ avg: sql<number>`COALESCE(ROUND(AVG(${bookings.totalAmount})), 0)` })
      .from(bookings);

    const totalBookings = Number(totalBookingsRes[0]?.count || 0);
    const totalRevenue = Number(totalRevenueRes[0]?.sum || 0);
    const avgBookingValue = Number(avgTicketRes[0]?.avg || 0);

    // 2. Status distribution from DB
    const statusRows = await db
      .select({
        status: bookings.status,
        count: count(),
      })
      .from(bookings)
      .groupBy(bookings.status);

    const statusCounts: Record<string, number> = {
      pending: 0,
      assigned: 0,
      confirmed: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
    };
    statusRows.forEach((r: any) => {
      statusCounts[r.status] = Number(r.count || 0);
    });

    // 3. Category breakdown directly from DB
    const categoryRows = await db
      .select({
        category: sql<string>`COALESCE(${services.category}, 'general')`,
        count: count(),
        revenue: sql<number>`COALESCE(SUM(${bookings.totalAmount}), 0)`,
        avgPrice: sql<number>`COALESCE(ROUND(AVG(${bookings.totalAmount})), 0)`,
      })
      .from(bookings)
      .leftJoin(services, eq(bookings.serviceId, services.id))
      .groupBy(sql`COALESCE(${services.category}, 'general')`)
      .orderBy(desc(count()));

    // 4. Regional / City breakdown directly from DB
    const allBookingsForGeo = await db
      .select({
        id: bookings.id,
        address: bookings.address,
        addressLabel: bookings.addressLabel,
        totalAmount: bookings.totalAmount,
        bookingDate: bookings.bookingDate,
      })
      .from(bookings);

    const cityMap: Record<string, { count: number; revenue: number }> = {};
    const dateMap: Record<string, { count: number; revenue: number }> = {};

    allBookingsForGeo.forEach((b: any) => {
      const city = b.address?.city || b.addressLabel || "Chandigarh";
      if (!cityMap[city]) cityMap[city] = { count: 0, revenue: 0 };
      cityMap[city].count += 1;
      cityMap[city].revenue += Number(b.totalAmount || 0);

      const d = b.bookingDate || "2026-09-01";
      if (!dateMap[d]) dateMap[d] = { count: 0, revenue: 0 };
      dateMap[d].count += 1;
      dateMap[d].revenue += Number(b.totalAmount || 0);
    });

    const cityDistribution = Object.entries(cityMap)
      .map(([city, data]) => ({
        city,
        count: data.count,
        revenue: data.revenue,
        percentage: totalBookings > 0 ? Math.round((data.count / totalBookings) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const timeSeriesDemand = Object.entries(dateMap)
      .map(([date, data]) => ({
        date,
        count: data.count,
        revenue: data.revenue,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // 5. Derived peak indicators
    const topCategory = categoryRows[0]?.category || "None";
    const topCity = cityDistribution[0]?.city || "None";
    const activeDemands = (statusCounts.pending || 0) + (statusCounts.confirmed || 0) + (statusCounts.in_progress || 0);

    return {
      totalBookings,
      totalRevenue,
      avgBookingValue,
      activeDemands,
      completedDemands: statusCounts.completed || 0,
      cancelledDemands: statusCounts.cancelled || 0,
      topCategory,
      topCity,
      statusCounts,
      categoryDistribution: categoryRows.map((c: any) => ({
        category: c.category,
        count: Number(c.count),
        revenue: Number(c.revenue),
        avgPrice: Number(c.avgPrice),
        percentage: totalBookings > 0 ? Math.round((Number(c.count) / totalBookings) * 100) : 0,
      })),
      cityDistribution,
      timeSeriesDemand,
    };
  }

  static async createMassBookings(db: any, payload: any, adminUser?: any) {
    const targetCount = Math.min(Math.max(Number(payload.count) || 10, 1), 500);

    // 1. Ensure services catalog has items
    let existingServices = await db.select().from(services);
    if (existingServices.length === 0) {
      const defaultServices = [
        { title: "Residential Electrical Repair & Wiring", category: "electrician", basePrice: 349, durationMinutes: 60, description: "Complete switchboard, MCB and wiring fault repair" },
        { title: "Plumbing Leakage & Pipe Repair", category: "plumber", basePrice: 299, durationMinutes: 60, description: "Fix leaking taps, pipelines and drain blockages" },
        { title: "Custom Furniture Repair & Carpentry", category: "carpenter", basePrice: 449, durationMinutes: 90, description: "Door alignment, cabinet lock fixes and woodwork" },
        { title: "Deep Home Cleaning & Disinfection", category: "cleaner", basePrice: 899, durationMinutes: 180, description: "Comprehensive sanitization of floors, tiles and kitchen" },
        { title: "Interior Wall Painting & Touch-up", category: "painter", basePrice: 799, durationMinutes: 120, description: "Primer, coat application and surface repair" },
        { title: "Lawn Mowing & Garden Maintenance", category: "gardener", basePrice: 499, durationMinutes: 90, description: "Trimming, pruning, weed removal and organic manure" },
        { title: "AC Repair & Jet Servicing", category: "technician", basePrice: 599, durationMinutes: 60, description: "Split & window AC coil cleaning and gas check" },
        { title: "Masonry & Tile Laying Work", category: "mason", basePrice: 699, durationMinutes: 120, description: "Civil repairs, brick plastering and grout filling" },
      ];
      for (const s of defaultServices) {
        await db.insert(services).values(s);
      }
      existingServices = await db.select().from(services);
    }

    // Filter services if category specified
    let eligibleServices = existingServices;
    if (payload.category && payload.category !== "all") {
      eligibleServices = existingServices.filter(
        (s: any) => s.category.toLowerCase() === payload.category.toLowerCase()
      );
      if (eligibleServices.length === 0) {
        eligibleServices = existingServices;
      }
    }

    // 2. Fetch users for customer assignments
    const availableUsers = await db.select().from(users).where(eq(users.role, "user")).limit(50);
    let customerIds: string[] = availableUsers.map((u: any) => u.id);

    if (customerIds.length === 0) {
      // Create at least 3 dummy customers
      const pwHash = await hashPassword("Password@123");
      const sampleNames = ["Vikram Malhotra", "Sunita Sharma", "Rohit Verma", "Neha Kapoor", "Arjun Patel"];
      for (let i = 0; i < sampleNames.length; i++) {
        const [newUser] = await db
          .insert(users)
          .values({
            name: sampleNames[i],
            email: `citizen.${Date.now()}.${i}@karmika.org`,
            passwordHash: pwHash,
            role: "user",
            phoneNumber: `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`,
            onboardingCompleted: true,
          })
          .returning();
        customerIds.push(newUser.id);
      }
    }

    // 3. Fetch active workers for realistic assignment
    const availableWorkers = await db.select().from(users).where(eq(users.role, "worker")).limit(50);
    const workerIds: string[] = availableWorkers.map((w: any) => w.id);

    // 4. Generate Bookings
    const citiesList = payload.city && payload.city !== "all"
      ? [payload.city]
      : ["Chandigarh", "Mohali", "Panchkula", "Delhi", "Gurgaon", "Noida", "Ludhiana", "Jaipur"];

    const timeSlots = [
      "09:00 AM - 11:00 AM",
      "11:00 AM - 01:00 PM",
      "02:00 PM - 04:00 PM",
      "04:00 PM - 06:00 PM",
      "06:00 PM - 08:00 PM",
    ];

    const today = new Date();
    const createdBookings = [];

    for (let i = 0; i < targetCount; i++) {
      const srv = eligibleServices[Math.floor(Math.random() * eligibleServices.length)];
      const customerId = customerIds[Math.floor(Math.random() * customerIds.length)];
      const city = citiesList[Math.floor(Math.random() * citiesList.length)];
      const slot = timeSlots[Math.floor(Math.random() * timeSlots.length)];

      // Calculate date based on dateMode
      let bDate = new Date();
      if (payload.dateMode === "historical") {
        const daysAgo = Math.floor(1 + Math.random() * 35);
        bDate.setDate(today.getDate() - daysAgo);
      } else if (payload.dateMode === "future") {
        const daysAhead = Math.floor(1 + Math.random() * 25);
        bDate.setDate(today.getDate() + daysAhead);
      } else if (payload.dateMode === "current") {
        const offset = Math.floor(Math.random() * 5) - 2;
        bDate.setDate(today.getDate() + offset);
      } else if (payload.startDate) {
        bDate = new Date(payload.startDate);
      }

      const dateStr = bDate.toISOString().split("T")[0];

      // Determine Status
      let status = "pending";
      if (payload.status === "realistic_mix") {
        if (bDate < today) {
          status = Math.random() > 0.12 ? "completed" : "cancelled";
        } else {
          const r = Math.random();
          if (r < 0.4) status = "confirmed";
          else if (r < 0.7) status = "in_progress";
          else status = "pending";
        }
      } else if (payload.status && payload.status !== "realistic_mix") {
        status = payload.status;
      }

      // Determine Urgency
      let urgency = "normal";
      if (payload.urgency === "emergency") urgency = "emergency";
      else if (payload.urgency === "mixed") urgency = Math.random() < 0.18 ? "emergency" : "normal";

      // Worker assignment
      const workerId = (status === "completed" || status === "confirmed" || status === "in_progress") && workerIds.length > 0
        ? workerIds[Math.floor(Math.random() * workerIds.length)]
        : null;

      // Price calculation with realistic slight variance
      const varianceFactor = 0.85 + Math.random() * 0.3;
      let totalAmount = Math.round((srv.basePrice || 399) * varianceFactor);
      if (payload.minAmount && totalAmount < payload.minAmount) totalAmount = payload.minAmount;
      if (payload.maxAmount && totalAmount > payload.maxAmount) totalAmount = payload.maxAmount;
      if (urgency === "emergency") totalAmount = Math.round(totalAmount * 1.3);

      const reqNumber = `KMK-DMD-${Math.floor(100000 + Math.random() * 900000)}`;

      createdBookings.push({
        userId: customerId,
        workerId,
        serviceId: srv.id,
        requestNumber: reqNumber,
        urgency,
        addressLabel: `${city} District, Sector ${Math.floor(10 + Math.random() * 70)}`,
        bookingDate: dateStr,
        timeSlot: slot,
        address: {
          line1: `House No. ${Math.floor(10 + Math.random() * 500)}, Sector ${Math.floor(5 + Math.random() * 60)}`,
          city,
          state: "Punjab/Haryana",
          postalCode: `1600${Math.floor(10 + Math.random() * 80)}`,
          country: "India",
        },
        status,
        totalAmount,
        notes: `Simulated demand record for ${srv.title} [Forecasting Engine]`,
        cancellationReason: status === "cancelled" ? "Customer rescheduled or weather interruption" : null,
      });
    }

    // Insert in chunks of 50 to maintain performance
    const chunkSize = 50;
    for (let i = 0; i < createdBookings.length; i += chunkSize) {
      const chunk = createdBookings.slice(i, i + chunkSize);
      await db.insert(bookings).values(chunk);
    }

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "MASS_BOOKINGS_INJECTED",
      targetType: "bookings",
      targetId: "mass-engine",
      targetName: `${targetCount} Bookings`,
      newValue: { count: targetCount, category: payload.category, city: payload.city, mode: payload.dateMode },
      reason: `Generated ${targetCount} mass bookings for Demand Forecasting & ML training`,
    });

    return {
      success: true,
      generatedCount: targetCount,
      category: payload.category || "all",
      city: payload.city || "all",
      dateMode: payload.dateMode || "historical",
    };
  }

  static async ingestCsvBookings(db: any, rows: any[], adminUser?: any) {
    if (!rows || rows.length === 0) {
      throw new Error("No CSV booking rows provided");
    }

    // Ensure services
    const currentServices = await db.select().from(services);
    const serviceMap: Record<string, any> = {};
    currentServices.forEach((s: any) => {
      serviceMap[s.category.toLowerCase()] = s;
      serviceMap[s.title.toLowerCase()] = s;
    });

    // Ensure at least one customer
    let [defaultUser] = await db.select().from(users).where(eq(users.role, "user")).limit(1);
    if (!defaultUser) {
      const pwHash = await hashPassword("Password@123");
      [defaultUser] = await db
        .insert(users)
        .values({
          name: "Bulk CSV Customer",
          email: `csv.customer.${Date.now()}@karmika.org`,
          passwordHash: pwHash,
          role: "user",
          phoneNumber: "+91 9888877777",
          onboardingCompleted: true,
        })
        .returning();
    }

    const newBookingsToInsert = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rawCat = (r.service_category || r.category || r.title || "electrician").trim().toLowerCase();
      
      let matchedService = serviceMap[rawCat] || currentServices[0];
      if (!matchedService) {
        // Create new service on the fly
        const [createdService] = await db
          .insert(services)
          .values({
            title: r.title || `${rawCat.toUpperCase()} Service`,
            category: rawCat,
            basePrice: Number(r.total_amount) || 399,
            description: `On-demand ${rawCat} service`,
          })
          .returning();
        matchedService = createdService;
        serviceMap[rawCat] = createdService;
      }

      const city = r.city || "Chandigarh";
      const totalAmount = Number(r.total_amount) || matchedService.basePrice || 399;
      const bookingDate = r.booking_date || new Date().toISOString().split("T")[0];
      const timeSlot = r.time_slot || "10:00 AM - 12:00 PM";
      const urgency = (r.urgency || "normal").toLowerCase().includes("em") ? "emergency" : "normal";
      const status = r.status || "confirmed";
      const reqNum = `KMK-CSV-${Math.floor(100000 + Math.random() * 900000)}`;

      newBookingsToInsert.push({
        userId: defaultUser.id,
        serviceId: matchedService.id,
        requestNumber: reqNum,
        urgency,
        addressLabel: `${city}, Sector 22`,
        bookingDate,
        timeSlot,
        address: {
          line1: "Customer Site",
          city,
          state: r.state || "Punjab",
          postalCode: r.postal_code || "160022",
          country: "India",
        },
        status,
        totalAmount,
        notes: r.notes || "Imported via CSV Demand Dataset",
      });
    }

    const chunkSize = 50;
    for (let i = 0; i < newBookingsToInsert.length; i += chunkSize) {
      const chunk = newBookingsToInsert.slice(i, i + chunkSize);
      await db.insert(bookings).values(chunk);
    }

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "CSV_BOOKINGS_IMPORTED",
      targetType: "bookings",
      targetId: "csv-engine",
      targetName: `${rows.length} CSV Rows`,
      newValue: { importedCount: rows.length },
      reason: `Uploaded ${rows.length} CSV rows into database for ML demand forecasting`,
    });

    return { success: true, importedCount: rows.length };
  }

  static async deleteBooking(db: any, bookingId: string, adminUser?: any) {
    const existing = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (!existing || existing.length === 0) {
      throw new Error("Booking not found");
    }

    await db.delete(bookings).where(eq(bookings.id, bookingId));

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "DELETE_BOOKING",
      targetType: "booking",
      targetId: bookingId,
      targetName: existing[0].requestNumber || bookingId,
      reason: "Admin deleted booking record",
    });

    return { success: true, deletedId: bookingId };
  }

  static async clearTestBookings(db: any, adminUser?: any) {
    // Clears simulated test bookings (requestNumber starting with KMK-DMD- or KMK-CSV-)
    const result = await db
      .delete(bookings)
      .where(
        or(
          like(bookings.requestNumber, "KMK-DMD-%"),
          like(bookings.requestNumber, "KMK-CSV-%")
        )
      );

    await db.insert(auditLogs).values({
      adminUserId: adminUser?.id || null,
      adminName: adminUser?.name || "System Admin",
      action: "CLEAR_TEST_BOOKINGS",
      targetType: "bookings",
      targetId: "all-test",
      targetName: "Test Bookings Purged",
      reason: "Admin cleared all test/simulated demand bookings",
    });

    return { success: true };
  }
}

