import { eq, and, or, desc, asc, sql, inArray, ilike, gte } from "drizzle-orm";
import {
  Database,
  users,
  companyProfiles,
  companyLocations,
  companyWorkers,
  companyActivityLog,
  companySettings,
  bookings,
  services,
  workerProfiles,
  workerAvailability,
  notifications,
  messages,
  reviews,
  payments,
  companyVerifications,
  workerApplications,
  policeWorkerVerifications,
} from "../../db";
import { AdminService } from "../admin/admin.service";

export class CompanyService {
  /**
   * Helper: Resolves the booking filter condition for this company.
   * Matches bookings explicitly booked for this company (via users.id or companyProfiles.id).
   * Strictly EXCLUDES NULL company_id so newly created companies never see random bookings.
   */
  static async getCompanyMatchCondition(db: Database, companyUserId: string) {
    const compProfile = await db
      .select({ id: companyProfiles.id })
      .from(companyProfiles)
      .where(eq(companyProfiles.userId, companyUserId))
      .limit(1);
    const companyProfileId = compProfile[0]?.id;

    return companyProfileId
      ? or(eq(bookings.companyId, companyUserId), eq(bookings.companyId, companyProfileId))
      : eq(bookings.companyId, companyUserId);
  }

  /**
   * Helper: Ensure default company settings exist
   */
  static async getOrCreateSettings(db: Database, companyUserId: string) {
    const existing = await db
      .select()
      .from(companySettings)
      .where(eq(companySettings.companyUserId, companyUserId))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const [created] = await db
      .insert(companySettings)
      .values({
        companyUserId,
        autoAssignEnabled: true,
        emailNotifications: true,
        pushNotifications: true,
        smsNotifications: false,
        preferredLanguage: "en",
        serviceRadiusKm: 25,
      })
      .returning();

    return created;
  }

  /**
   * Helper: Check if company is verified by Police Authority
   */
  static async isCompanyPoliceVerified(db: Database, companyUserId: string) {
    const isPoliceVerificationRequired = await AdminService.isPoliceVerificationRequired(db);

    const [ver] = await db
      .select()
      .from(companyVerifications)
      .where(eq(companyVerifications.companyUserId, companyUserId))
      .limit(1);

    if (!isPoliceVerificationRequired) {
      return {
        isVerified: true,
        status: ver ? ver.status : "approved",
        record: ver || null,
      };
    }

    if (!ver) {
      // Look up company profile to auto-create pending verification record if missing
      const [profile] = await db
        .select()
        .from(companyProfiles)
        .where(eq(companyProfiles.userId, companyUserId))
        .limit(1);

      if (profile) {
        const randomSuffix = Math.floor(2000 + Math.random() * 8000);
        const refNumber = `CR-${randomSuffix}`;
        const todayStr = new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

        const [created] = await db
          .insert(companyVerifications)
          .values({
            referenceNumber: refNumber,
            companyUserId,
            companyName: profile.organizationName,
            cin: `COOP-CHD-2026-${Math.floor(10000 + Math.random() * 90000)}`,
            companyType: profile.organizationType,
            registrationDate: todayStr,
            address: "Commercial Office, Sector 22",
            city: "Chandigarh",
            state: "Chandigarh (UT)",
            contactEmail: profile.businessEmail,
            contactPhone: profile.businessPhone,
            authorizedPerson: profile.representative,
            requestDate: todayStr,
            status: "pending",
            policeStation: "Sector 17 Police Station (Economic Offences Wing)",
            stationDistrict: "Central District Chandigarh",
            remarks: "Company registration submitted. Awaiting police verification clearance.",
            documents: [
              {
                id: "cdoc_1",
                title: "State Cooperative Registration Certificate",
                type: "Statutory Registration",
                status: "Attached",
                filename: `coop_reg_${companyUserId.slice(0, 8)}.pdf`,
                date: todayStr,
              },
            ],
          })
          .returning();

        return { isVerified: false, status: "pending", record: created };
      }
      return { isVerified: false, status: "pending", record: null };
    }

    return {
      isVerified: ver.status === "approved",
      status: ver.status,
      record: ver,
    };
  }

  /**
   * Get Company's own Police Verification Status
   */
  static async getPoliceStatus(db: Database, companyUserId: string) {
    const res = await this.isCompanyPoliceVerified(db, companyUserId);
    return {
      isVerified: res.isVerified,
      status: res.status,
      referenceNumber: res.record?.referenceNumber || null,
      policeStation: res.record?.policeStation || "Sector 17 Police Station (Economic Offences Wing)",
      stationDistrict: res.record?.stationDistrict || "Central District Chandigarh",
      remarks: res.record?.remarks || "",
      rejectionReason: res.record?.rejectionReason || "",
      verifiedAt: res.record?.verifiedAt || null,
    };
  }

  /**
   * 1. Dashboard Overview
   */
  static async getDashboard(db: Database, companyUserId: string) {
    const companyMatch = await this.getCompanyMatchCondition(db, companyUserId);

    // Run independent aggregate queries concurrently for better performance
    const [
      newRequestsCountRes,
      pendingAssignmentCountRes,
      activeServicesCountRes,
      completedServicesCountRes,
      enrolledWorkers,
      emergencyList,
      newRequestsList,
      recentActivity
    ] = await Promise.all([
      // New requests (pending & unassigned, strictly booked for this company)
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bookings)
        .where(
          and(
            companyMatch,
            eq(bookings.status, "pending"),
            sql`${bookings.workerId} IS NULL`
          )
        ),

      // Pending assignment (belonging to this company, no worker yet)
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bookings)
        .where(
          and(
            companyMatch,
            sql`${bookings.workerId} IS NULL`,
            inArray(bookings.status, ["pending", "assigned"])
          )
        ),

      // Active services
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bookings)
        .where(
          and(
            companyMatch,
            inArray(bookings.status, ["assigned", "confirmed", "in_progress"])
          )
        ),

      // Completed services
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(bookings)
        .where(
          and(companyMatch, eq(bookings.status, "completed"))
        ),

      // Available workers count
      db
        .select({ workerUserId: companyWorkers.workerUserId })
        .from(companyWorkers)
        .where(
          and(
            eq(companyWorkers.companyUserId, companyUserId),
            eq(companyWorkers.status, "active")
          )
        ),

      // 1.2 Emergency Requests Widget (urgent items booked for this company needing fast action)
      db
        .select({
          id: bookings.id,
          requestNumber: bookings.requestNumber,
          urgency: bookings.urgency,
          serviceTitle: services.title,
          serviceCategory: services.category,
          customerName: users.name,
          customerPhone: users.phoneNumber,
          addressLabel: bookings.addressLabel,
          bookingDate: bookings.bookingDate,
          timeSlot: bookings.timeSlot,
          status: bookings.status,
          createdAt: bookings.createdAt,
        })
        .from(bookings)
        .innerJoin(services, eq(bookings.serviceId, services.id))
        .innerJoin(users, eq(bookings.userId, users.id))
        .where(
          and(
            companyMatch,
            eq(bookings.urgency, "emergency"),
            sql`${bookings.workerId} IS NULL`,
            inArray(bookings.status, ["pending", "assigned"])
          )
        )
        .orderBy(desc(bookings.createdAt))
        .limit(5),

      // 1.3 New Service Requests (first 6 booked for this company)
      db
        .select({
          id: bookings.id,
          requestNumber: bookings.requestNumber,
          serviceTitle: services.title,
          serviceCategory: services.category,
          customerName: users.name,
          customerPhone: users.phoneNumber,
          addressLabel: bookings.addressLabel,
          bookingDate: bookings.bookingDate,
          timeSlot: bookings.timeSlot,
          urgency: bookings.urgency,
          status: bookings.status,
          totalAmount: bookings.totalAmount,
          notes: bookings.notes,
          createdAt: bookings.createdAt,
        })
        .from(bookings)
        .innerJoin(services, eq(bookings.serviceId, services.id))
        .innerJoin(users, eq(bookings.userId, users.id))
        .where(
          and(
            companyMatch,
            sql`${bookings.workerId} IS NULL`,
            inArray(bookings.status, ["pending", "assigned"])
          )
        )
        .orderBy(desc(bookings.createdAt))
        .limit(6),

      // 1.6 Recent Activity
      db
        .select()
        .from(companyActivityLog)
        .where(eq(companyActivityLog.companyUserId, companyUserId))
        .orderBy(desc(companyActivityLog.createdAt))
        .limit(6)
    ]);

    const enrolledWorkerIds = enrolledWorkers.map((w) => w.workerUserId);
    let availableWorkersCount = 0;
    if (enrolledWorkerIds.length > 0) {
      const availRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(workerAvailability)
        .where(
          and(
            inArray(workerAvailability.workerId, enrolledWorkerIds),
            eq(workerAvailability.isAvailableManual, true)
          )
        );
      availableWorkersCount = availRes[0]?.count || 0;
    }



    // 1.4 Company Workers & Current Availability
    let workerAvailabilityList: any[] = [];
    if (enrolledWorkerIds.length > 0) {
      const workersData = await db
        .select({
          workerId: users.id,
          name: users.name,
          phone: users.phoneNumber,
          profession: workerProfiles.profession,
          profilePictureUrl: workerProfiles.profilePictureUrl,
          experience: workerProfiles.experience,
          isAvailable: workerAvailability.isAvailableManual,
        })
        .from(users)
        .innerJoin(workerProfiles, eq(users.id, workerProfiles.userId))
        .leftJoin(workerAvailability, eq(users.id, workerAvailability.workerId))
        .where(inArray(users.id, enrolledWorkerIds))
        .limit(8);

      // Add rating for each worker
      workerAvailabilityList = await Promise.all(
        workersData.map(async (w) => {
          const ratingRes = await db
            .select({
              avg: sql<number | null>`AVG(${reviews.rating})::float`,
              totalReviews: sql<number>`count(*)::int`,
            })
            .from(reviews)
            .innerJoin(workerProfiles, eq(reviews.workerProfileId, workerProfiles.id))
            .where(eq(workerProfiles.userId, w.workerId));

          const totalRev = ratingRes[0]?.totalReviews || 0;
          const avgRating = totalRev > 0 && ratingRes[0]?.avg != null ? Number(ratingRes[0].avg.toFixed(1)) : 0.0;

          return {
            id: w.workerId,
            name: w.name,
            phone: w.phone,
            profession: w.profession,
            profilePictureUrl: w.profilePictureUrl,
            experience: w.experience,
            rating: avgRating,
            totalReviews: totalRev,
            isAvailable: w.isAvailable ?? true,
          };
        })
      );
    }

    // 1.5 Today's Assignments
    const todayAssignments = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceTitle: services.title,
        customerName: users.name,
        workerId: bookings.workerId,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        status: bookings.status,
        addressLabel: bookings.addressLabel,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(
        and(
          companyMatch,
          sql`${bookings.workerId} IS NOT NULL`
        )
      )
      .orderBy(desc(bookings.createdAt))
      .limit(6);

    // Populate worker names for assignments
    const todayAssignmentsWithWorkers = await Promise.all(
      todayAssignments.map(async (a) => {
        let workerName = "Unassigned";
        if (a.workerId) {
          const wRes = await db
            .select({ name: users.name })
            .from(users)
            .where(eq(users.id, a.workerId))
            .limit(1);
          if (wRes.length > 0) workerName = wRes[0].name;
        }
        return { ...a, workerName };
      })
    );



    return {
      stats: {
        newRequests: newRequestsCountRes[0]?.count || 0,
        pendingAssignment: pendingAssignmentCountRes[0]?.count || 0,
        activeServices: activeServicesCountRes[0]?.count || 0,
        completedServices: completedServicesCountRes[0]?.count || 0,
        availableWorkers: availableWorkersCount,
      },
      emergencyRequests: emergencyList,
      newServiceRequests: newRequestsList,
      workerAvailability: workerAvailabilityList,
      todayAssignments: todayAssignmentsWithWorkers,
      recentActivity,
    };
  }

  /**
   * 2. Company Profile
   */
  static async getProfile(db: Database, companyUserId: string) {
    const userRes = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phoneNumber: users.phoneNumber,
        role: users.role,
        onboardingCompleted: users.onboardingCompleted,
      })
      .from(users)
      .where(eq(users.id, companyUserId))
      .limit(1);

    if (userRes.length === 0) {
      throw new Error("Company user not found");
    }

    const profileRes = await db
      .select()
      .from(companyProfiles)
      .where(eq(companyProfiles.userId, companyUserId))
      .limit(1);

    let locations: any[] = [];
    if (profileRes.length > 0) {
      locations = await db
        .select()
        .from(companyLocations)
        .where(eq(companyLocations.companyProfileId, profileRes[0].id));
    }

    return {
      user: userRes[0],
      profile: profileRes[0] || null,
      locations,
    };
  }

  static async updateProfile(db: Database, companyUserId: string, data: any) {
    const existing = await db
      .select()
      .from(companyProfiles)
      .where(eq(companyProfiles.userId, companyUserId))
      .limit(1);

    if (existing.length === 0) {
      throw new Error("Company profile not found");
    }

    const [updated] = await db
      .update(companyProfiles)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(companyProfiles.userId, companyUserId))
      .returning();

    return updated;
  }

  /**
   * 3. Service Requests Listing (with filters)
   */
  static async getServiceRequests(
    db: Database,
    companyUserId: string,
    filters?: {
      status?: string; // 'all' | 'new' | 'emergency' | 'assigned' | 'in_progress' | 'completed'
      urgency?: string; // 'all' | 'normal' | 'emergency'
      search?: string;
    }
  ) {
    const companyMatch = await this.getCompanyMatchCondition(db, companyUserId);

    const conditions = [
      companyMatch,
    ];

    if (filters?.urgency && filters.urgency !== "all") {
      conditions.push(eq(bookings.urgency, filters.urgency));
    }

    if (filters?.status && filters.status !== "all") {
      if (filters.status === "new") {
        conditions.push(sql`${bookings.workerId} IS NULL`);
        conditions.push(eq(bookings.status, "pending"));
      } else if (filters.status === "emergency") {
        conditions.push(eq(bookings.urgency, "emergency"));
      } else if (filters.status === "assigned") {
        conditions.push(sql`${bookings.workerId} IS NOT NULL`);
      } else {
        conditions.push(eq(bookings.status, filters.status));
      }
    }

    if (filters?.search) {
      conditions.push(
        or(
          ilike(services.title, `%${filters.search}%`),
          ilike(services.category, `%${filters.search}%`),
          ilike(users.name, `%${filters.search}%`),
          ilike(bookings.requestNumber, `%${filters.search}%`)
        )!
      );
    }

    const rows = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceId: services.id,
        serviceTitle: services.title,
        serviceCategory: services.category,
        customerId: users.id,
        customerName: users.name,
        customerPhone: users.phoneNumber,
        addressLabel: bookings.addressLabel,
        address: bookings.address,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        urgency: bookings.urgency,
        status: bookings.status,
        totalAmount: bookings.totalAmount,
        notes: bookings.notes,
        workerId: bookings.workerId,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(bookings.createdAt));

    // Append worker name if assigned
    const results = await Promise.all(
      rows.map(async (r) => {
        let assignedWorker: any = null;
        if (r.workerId) {
          const w = await db
            .select({ id: users.id, name: users.name, phone: users.phoneNumber })
            .from(users)
            .where(eq(users.id, r.workerId))
            .limit(1);
          if (w.length > 0) assignedWorker = w[0];
        }
        return {
          ...r,
          assignedWorker,
        };
      })
    );

    return results;
  }

  /**
   * 4. Service Request Details + Ranked Candidate Workers (with Fairness Rotation)
   */
  static async getServiceRequestDetails(
    db: Database,
    companyUserId: string,
    requestId: string
  ) {
    const companyMatch = await this.getCompanyMatchCondition(db, companyUserId);

    const bookingRes = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceId: services.id,
        serviceTitle: services.title,
        serviceCategory: services.category,
        servicePrice: services.basePrice,
        customerId: users.id,
        customerName: users.name,
        customerPhone: users.phoneNumber,
        customerEmail: users.email,
        addressLabel: bookings.addressLabel,
        address: bookings.address,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        urgency: bookings.urgency,
        status: bookings.status,
        totalAmount: bookings.totalAmount,
        notes: bookings.notes,
        workerId: bookings.workerId,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(and(eq(bookings.id, requestId), companyMatch))
      .limit(1);

    if (bookingRes.length === 0) {
      throw new Error("Service request not found");
    }

    const booking = bookingRes[0];

    // Assigned worker info (if any)
    let assignedWorker: any = null;
    if (booking.workerId) {
      const wInfo = await db
        .select({
          id: users.id,
          name: users.name,
          phone: users.phoneNumber,
          profession: workerProfiles.profession,
          rating: sql<number>`5.0`,
        })
        .from(users)
        .leftJoin(workerProfiles, eq(users.id, workerProfiles.userId))
        .where(eq(users.id, booking.workerId))
        .limit(1);
      if (wInfo.length > 0) assignedWorker = wInfo[0];
    }

    // Fairness Candidates: Find enrolled workers matching skill/category
    const enrolled = await db
      .select({ workerUserId: companyWorkers.workerUserId })
      .from(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.status, "active")
        )
      );

    const enrolledWorkerIds = enrolled.map((e) => e.workerUserId);

    let candidates: any[] = [];
    if (enrolledWorkerIds.length > 0) {
      const workers = await db
        .select({
          id: users.id,
          name: users.name,
          phone: users.phoneNumber,
          profession: workerProfiles.profession,
          experience: workerProfiles.experience,
          profilePictureUrl: workerProfiles.profilePictureUrl,
          isAvailable: workerAvailability.isAvailableManual,
          availableSince: workerAvailability.updatedAt,
        })
        .from(users)
        .innerJoin(workerProfiles, eq(users.id, workerProfiles.userId))
        .leftJoin(workerAvailability, eq(users.id, workerAvailability.workerId))
        .where(inArray(users.id, enrolledWorkerIds));

      // Calculate fairness rotation metrics for each candidate
      const evaluated = await Promise.all(
        workers.map(async (worker) => {
          // Lifetime total assignments ever given to this worker
          const totalJobsRes = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(bookings)
            .where(eq(bookings.workerId, worker.id));
          const totalJobsAssigned = totalJobsRes[0]?.count || 0;

          // Rolling 24-Hour Workload (Jobs assigned today/last 24 hours) for fair daily distribution
          const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
          const recentJobsRes = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(bookings)
            .where(
              and(
                eq(bookings.workerId, worker.id),
                gte(bookings.createdAt, oneDayAgo)
              )
            );
          const recentJobsToday = recentJobsRes[0]?.count || 0;

          // Active/ongoing jobs currently assigned to this worker
          const activeJobsRes = await db
            .select({ count: sql<number>`count(*)::int` })
            .from(bookings)
            .where(
              and(
                eq(bookings.workerId, worker.id),
                inArray(bookings.status, ["assigned", "confirmed", "in_progress"])
              )
            );
          const activeJobs = activeJobsRes[0]?.count || 0;

          // Most recent job assignment timestamp
          const lastJobRes = await db
            .select({ createdAt: bookings.createdAt })
            .from(bookings)
            .where(eq(bookings.workerId, worker.id))
            .orderBy(desc(bookings.createdAt))
            .limit(1);
          const lastAssignedAt = lastJobRes[0]?.createdAt || null;

          // ACTIVE SHIFT WAITING TIME (Prevents Vacation Exploit):
          // A worker only earns waiting credit while actually ONLINE.
          // If a worker was on vacation for 2 weeks and toggled online 15 minutes ago,
          // their waiting time starts when they clocked in, NOT 2 weeks ago!
          const lastJobTime = lastAssignedAt ? new Date(lastAssignedAt).getTime() : 0;
          const cameOnlineTime = worker.availableSince ? new Date(worker.availableSince).getTime() : 0;
          const effectiveWaitStart = Math.max(lastJobTime, cameOnlineTime);

          // Worker rating
          const ratingRes = await db
            .select({
              avg: sql<number | null>`AVG(${reviews.rating})::float`,
              count: sql<number>`count(*)::int`,
            })
            .from(reviews)
            .innerJoin(workerProfiles, eq(reviews.workerProfileId, workerProfiles.id))
            .where(eq(workerProfiles.userId, worker.id));

          const totalRev = ratingRes[0]?.count || 0;
          const avgRating = totalRev > 0 && ratingRes[0]?.avg != null ? Number(ratingRes[0].avg.toFixed(1)) : 4.8;

          // Skill match flag (fuzzy match between profession and service category/title)
          const prof = (worker.profession || "").toLowerCase();
          const cat = (booking.serviceCategory || "").toLowerCase();
          const title = (booking.serviceTitle || "").toLowerCase();
          const isSkillMatch =
            prof.includes(cat) ||
            cat.includes(prof) ||
            title.includes(prof) ||
            (prof.includes("cleaner") && cat.includes("clean")) ||
            (prof.includes("plumber") && cat.includes("plumb")) ||
            (prof.includes("electric") && cat.includes("electric"));

          return {
            id: worker.id,
            name: worker.name,
            phone: worker.phone,
            profession: worker.profession,
            experience: worker.experience,
            profilePictureUrl: worker.profilePictureUrl,
            rating: avgRating,
            totalReviews: totalRev,
            isAvailable: worker.isAvailable ?? true,
            isSkillMatch,
            activeJobs,
            recentJobsToday,
            totalJobsAssigned,
            lastAssignedAt,
            effectiveWaitStart,
          };
        })
      );

      // COOPERATIVE EQUAL-OPPORTUNITY ALLOCATION ALGORITHM (ROLLING DAILY FAIRNESS):
      // 1. Availability check: Worker must be active & available
      // 2. Overload check: Idle workers (0 active jobs) take priority over busy workers
      // 3. Relevant trade/skill match: Specialist in requested service category
      // 4. Daily Workload Equity (Rolling 24h): Workers with fewer jobs assigned TODAY get priority so daily income is shared equally
      // 5. Active Waiting Time (FIFO Round-Robin): Worker who clocked-in and has been waiting longest gets the next offer
      // 6. Quality & Star Rating: Quality tie-breaker when daily workload and waiting times are balanced
      // 7. Professional experience: Secondary tie-breaker
      evaluated.sort((a, b) => {
        // 1. Availability check
        if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;

        // 2. Overload check: idle workers with 0 active jobs take priority
        if (a.activeJobs !== b.activeJobs) return a.activeJobs - b.activeJobs;

        // 3. Relevant skill match
        if (a.isSkillMatch !== b.isSkillMatch) return a.isSkillMatch ? -1 : 1;

        // 4. Daily Workload balancing (Rolling 24h): prioritize workers with fewer assignments today
        if (a.recentJobsToday !== b.recentJobsToday) {
          return a.recentJobsToday - b.recentJobsToday;
        }

        // 5. Active Waiting Time (FIFO: oldest effective wait start gets the next job)
        // Workers on vacation only count from when they actually clocked in!
        if (a.effectiveWaitStart !== b.effectiveWaitStart) {
          return a.effectiveWaitStart - b.effectiveWaitStart;
        }

        // 6. Star rating quality check (tie-breaker for balanced workers)
        const ratingDiff = (b.rating || 0) - (a.rating || 0);
        if (Math.abs(ratingDiff) >= 0.1) return ratingDiff;

        // 7. Professional experience
        const expA = Number(a.experience) || 0;
        const expB = Number(b.experience) || 0;
        if (expA !== expB) return expB - expA;

        return 0;
      });

      // Mark the top fair candidate
      candidates = evaluated.map((candidate, index) => ({
        ...candidate,
        fairnessRank: index + 1,
        isFairChoice: index === 0,
      }));
    }

    return {
      booking,
      assignedWorker,
      recommendedWorkers: candidates,
    };
  }

  /**
   * 5. Automated Fair Allocation Engine (Single Request)
   */
  static async autoAssignWorker(
    db: Database,
    companyUserId: string,
    requestId: string
  ) {
    const details = await this.getServiceRequestDetails(db, companyUserId, requestId);
    const booking = details.booking;

    if (booking.workerId && booking.status !== "pending") {
      throw new Error("Worker is already assigned to this request");
    }

    let selectedWorker;

    if (booking.workerId) {
      // User specifically requested this worker
      selectedWorker = details.recommendedWorkers.find((w) => w.id === booking.workerId);
      if (!selectedWorker) {
         // Fallback if not in recommended for some reason
         selectedWorker = { id: booking.workerId, name: "Requested Worker", totalJobsAssigned: 0, fairnessRank: 1 };
      }
    } else {
      const availableCandidates = details.recommendedWorkers.filter(
        (c) => c.isAvailable && c.activeJobs === 0
      );

      // Pick the fairest matching candidate (top ranked)
      selectedWorker =
        availableCandidates.find((c) => c.isSkillMatch) ||
        availableCandidates[0] ||
        details.recommendedWorkers[0];
    }

    if (!selectedWorker) {
      throw new Error(
        "No enrolled workers found in your cooperative to assign to this request. Please enroll workers first."
      );
    }

    // Execute Assignment
    const [updatedBooking] = await db
      .update(bookings)
      .set({
        workerId: selectedWorker.id,
        companyId: companyUserId,
        status: "assigned",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, requestId))
      .returning();

    // Log Activity
    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "auto_dispatched",
      message: `Auto-assigned worker ${selectedWorker.name} to ${booking.serviceTitle} for ${booking.customerName} (${selectedWorker.totalJobsAssigned} previous jobs, rank #1 fair dispatch)`,
      metadata: {
        bookingId: requestId,
        workerId: selectedWorker.id,
        workerName: selectedWorker.name,
        fairnessRank: selectedWorker.fairnessRank,
      },
    });

    // Notify Worker
    await db.insert(notifications).values({
      userId: selectedWorker.id,
      title: "New Job Dispatched by Cooperative",
      message: `You have been allocated a ${booking.urgency === "emergency" ? "🚨 EMERGENCY " : ""}${booking.serviceTitle} request for ${booking.customerName} at ${booking.timeSlot}.`,
      type: "booking",
      metadata: { bookingId: requestId, companyId: companyUserId },
    });

    // Create Initial Direct Message between Worker and Customer
    if (booking.customerId) {
      await db.insert(messages).values({
        senderId: selectedWorker.id,
        receiverId: booking.customerId,
        bookingId: requestId,
        content: `Hello ${booking.customerName || "Customer"}! I have been dispatched by our cooperative for your ${booking.serviceTitle} service request. I will arrive on ${booking.bookingDate} (${booking.timeSlot}). Please let me know if you have any questions or special instructions.`,
      });

      // Notify Customer
      await db.insert(notifications).values({
        userId: booking.customerId,
        title: "Service Professional Dispatched",
        message: `${selectedWorker.name} has been dispatched for your ${booking.serviceTitle} booking on ${booking.bookingDate} (${booking.timeSlot}).`,
        type: "booking",
        metadata: { bookingId: requestId, workerId: selectedWorker.id, companyId: companyUserId },
      });
    }

    return {
      success: true,
      message: `Worker ${selectedWorker.name} successfully assigned to ${booking.serviceTitle}`,
      booking: updatedBooking,
      assignedWorker: selectedWorker,
      fairnessDetails: {
        rotationRank: selectedWorker.fairnessRank,
        totalJobsAssigned: selectedWorker.totalJobsAssigned,
        isFairChoice: true,
      },
    };
  }

  /**
   * 5.1 Send Automated Opportunity Request to Fairest Worker (Equal Opportunity Distribution)
   */
  static async sendOpportunityRequest(
    db: Database,
    companyUserId: string,
    requestId: string
  ) {
    const details = await this.getServiceRequestDetails(db, companyUserId, requestId);
    const booking = details.booking;

    if (booking.status === "assigned" || booking.status === "in_progress" || booking.status === "completed") {
      throw new Error(`Cannot send request: Booking is already ${booking.status}`);
    }

    const bookingAny = booking as any;
    const declined: string[] = Array.isArray(bookingAny.declinedWorkerIds) ? bookingAny.declinedWorkerIds : [];

    // Filter out workers who already declined this job or who are currently busy
    let eligibleCandidates = details.recommendedWorkers.filter(
      (c) => !declined.includes(c.id) && c.isAvailable && c.activeJobs === 0
    );

    // Fall back to any available non-declined worker if all workers have ongoing tasks
    if (eligibleCandidates.length === 0) {
      eligibleCandidates = details.recommendedWorkers.filter(
        (c) => !declined.includes(c.id) && c.isAvailable
      );
    }

    if (eligibleCandidates.length === 0) {
      throw new Error(
        declined.length > 0
          ? "All eligible enrolled workers have declined or are busy with active jobs."
          : "No available workers found in your cooperative to take this request."
      );
    }

    // Top ranked candidate according to priority (availability, idle status, skill match, star rating, experience)
    const selectedWorker = eligibleCandidates[0];

    const [updatedBooking] = await db
      .update(bookings)
      .set({
        workerId: selectedWorker.id,
        companyId: companyUserId,
        status: "offered",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, requestId))
      .returning();

    // Log Activity
    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "offer_sent",
      message: `Automated job request sent to ${selectedWorker.name} (★${selectedWorker.rating || 5.0}) for ${booking.serviceTitle} (${selectedWorker.totalJobsAssigned} previous assignments)`,
      metadata: {
        bookingId: requestId,
        workerId: selectedWorker.id,
        workerName: selectedWorker.name,
      },
    });

    // Notify Worker
    await db.insert(notifications).values({
      userId: selectedWorker.id,
      title: "✨ New Job Opportunity Offered!",
      message: `Your cooperative has prioritized and offered you a ${booking.urgency === "emergency" ? "🚨 EMERGENCY " : ""}${booking.serviceTitle} service for ${booking.customerName} on ${booking.bookingDate} (${booking.timeSlot}). Accept now to confirm!`,
      type: "booking",
      metadata: { bookingId: requestId, companyId: companyUserId, action: "job_offer" },
    });

    return {
      success: true,
      message: `Automated job offer sent to ${selectedWorker.name}. Awaiting worker acceptance.`,
      booking: updatedBooking,
      assignedWorker: selectedWorker,
      fairnessDetails: {
        rotationRank: selectedWorker.fairnessRank || 1,
        totalJobsAssigned: selectedWorker.totalJobsAssigned,
        rating: selectedWorker.rating || 5.0,
        isFairChoice: true,
      },
    };
  }

  /**
   * 5.2 Cascade Job Opportunity to Next Available Worker in Queue
   */
  static async cascadeNextOpportunityWorker(
    db: Database,
    companyUserId: string,
    requestId: string,
    updatedDeclinedList: string[]
  ) {
    const details = await this.getServiceRequestDetails(db, companyUserId, requestId);
    const booking = details.booking;

    // Filter candidate workers excluding everyone who has already declined
    let nextCandidates = details.recommendedWorkers.filter(
      (c) => !updatedDeclinedList.includes(c.id) && c.isAvailable && c.activeJobs === 0
    );

    // Fallback to available workers if none currently have 0 active jobs
    if (nextCandidates.length === 0) {
      nextCandidates = details.recommendedWorkers.filter(
        (c) => !updatedDeclinedList.includes(c.id) && c.isAvailable
      );
    }

    if (nextCandidates.length > 0) {
      // Pick the next best candidate in priority order
      const nextWorker = nextCandidates[0];

      await db
        .update(bookings)
        .set({
          workerId: nextWorker.id,
          companyId: companyUserId,
          status: "offered",
          declinedWorkerIds: updatedDeclinedList,
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, requestId));

      // Notify the next worker
      await db.insert(notifications).values({
        userId: nextWorker.id,
        title: "✨ New Job Opportunity Offered!",
        message: `Your cooperative has offered you a ${booking.serviceTitle} for ${booking.customerName} on ${booking.bookingDate} (${booking.timeSlot}). Accept now to confirm!`,
        type: "booking",
        metadata: { bookingId: requestId, companyId: companyUserId, action: "job_offer" },
      });

      // Log Activity
      await db.insert(companyActivityLog).values({
        companyUserId,
        type: "offer_cascaded",
        message: `Opportunity automatically cascaded to next available specialist ${nextWorker.name} (★${nextWorker.rating || 5.0}, ${nextWorker.totalJobsAssigned} previous opportunities)`,
        metadata: { bookingId: requestId, workerId: nextWorker.id, workerName: nextWorker.name },
      });

      // Notify company
      await db.insert(notifications).values({
        userId: companyUserId,
        title: "Job Request Automatically Cascaded",
        message: `A worker declined booking #${booking.requestNumber || booking.id.slice(0, 8)}. System automatically routed the offer to ${nextWorker.name} (★${nextWorker.rating || 5.0}) based on priority ranking.`,
        type: "system",
        metadata: { bookingId: requestId, nextWorkerId: nextWorker.id },
      });

      return {
        cascaded: true,
        nextWorkerId: nextWorker.id,
        nextWorkerName: nextWorker.name,
      };
    } else {
      // ALL ENROLLED WORKERS HAVE DECLINED / ARE UNAVAILABLE
      await db
        .update(bookings)
        .set({
          workerId: null,
          status: "cancelled",
          escrowStatus: "refunded",
          declinedWorkerIds: updatedDeclinedList,
          cancellationReason: "All enrolled company specialists declined or were unavailable to fulfill this request.",
          updatedAt: new Date(),
        })
        .where(eq(bookings.id, requestId));

      // Automatically refund payment held in escrow
      await db
        .update(payments)
        .set({
          status: "refunded",
          escrowStatus: "refunded",
          releasedAt: new Date(),
        })
        .where(eq(payments.bookingId, requestId));

      // Notify customer that all specialists declined and payment was refunded
      if (booking.customerId) {
        await db.insert(notifications).values({
          userId: booking.customerId,
          title: "Service Request Unavailable - Payment Refunded",
          message: `All available service professionals for ${booking.serviceTitle} declined or are currently busy. Your booking #${booking.requestNumber || booking.id.slice(0, 8)} has been cancelled and your escrow payment of ₹${booking.totalAmount} has been refunded to your original payment method.`,
          type: "booking",
          metadata: { bookingId: requestId, status: "cancelled", escrowStatus: "refunded" },
        });
      }

      // Notify company
      await db.insert(notifications).values({
        userId: companyUserId,
        title: "All Workers Declined Request - Request Cancelled",
        message: `All eligible enrolled workers have declined booking #${booking.requestNumber || booking.id.slice(0, 8)}. The request was automatically cancelled and payment refunded to the customer.`,
        type: "system",
        metadata: { bookingId: requestId },
      });

      // Log Company Activity
      await db.insert(companyActivityLog).values({
        companyUserId,
        type: "request_exhausted",
        message: `All enrolled specialists declined booking #${booking.requestNumber || booking.id.slice(0, 8)}. Request automatically cancelled and customer payment refunded.`,
        metadata: { bookingId: requestId, declinedWorkerIds: updatedDeclinedList },
      });

      return {
        cascaded: false,
        nextWorkerId: null,
        nextWorkerName: null,
      };
    }
  }

  /**
   * 5.3 Re-Route Request to Next Worker Manually from Company Portal
   */
  static async reRouteRequest(
    db: Database,
    companyUserId: string,
    requestId: string
  ) {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, requestId)).limit(1);
    if (!booking) throw new Error("Request not found");

    const declined = Array.isArray(booking.declinedWorkerIds) ? [...booking.declinedWorkerIds] : [];
    if (booking.workerId && !declined.includes(booking.workerId)) {
      declined.push(booking.workerId);
    }

    return this.cascadeNextOpportunityWorker(db, companyUserId, requestId, declined);
  }

  /**
   * 6. Batch Auto-Dispatch All Unassigned Requests
   */
  static async autoDispatchAll(db: Database, companyUserId: string) {
    const companyMatch = await this.getCompanyMatchCondition(db, companyUserId);

    const unassigned = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(
        and(
          companyMatch,
          sql`${bookings.workerId} IS NULL`,
          eq(bookings.status, "pending")
        )
      );

    const results: any[] = [];
    let successCount = 0;
    let failedCount = 0;

    for (const item of unassigned) {
      try {
        const assigned = await this.autoAssignWorker(db, companyUserId, item.id);
        results.push({ id: item.id, status: "assigned", worker: assigned.assignedWorker.name });
        successCount++;
      } catch (err: any) {
        results.push({ id: item.id, status: "failed", error: err.message });
        failedCount++;
      }
    }

    return {
      totalFound: unassigned.length,
      successCount,
      failedCount,
      details: results,
    };
  }

  /**
   * 7. Manual Worker Assignment (Override)
   */
  static async manualAssignWorker(
    db: Database,
    companyUserId: string,
    requestId: string,
    workerId: string
  ) {
    // Verify worker belongs to company
    const enrolled = await db
      .select()
      .from(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.workerUserId, workerId),
          eq(companyWorkers.status, "active")
        )
      )
      .limit(1);

    if (enrolled.length === 0) {
      throw new Error("Worker is not an enrolled active member of this cooperative");
    }

    const workerUser = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, workerId))
      .limit(1);

    const workerName = workerUser[0]?.name || "Worker";

    const bookingRes = await db
      .select({
        serviceTitle: services.title,
        customerName: users.name,
        userId: bookings.userId,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(eq(bookings.id, requestId))
      .limit(1);

    const serviceTitle = bookingRes[0]?.serviceTitle || "Service";
    const customerName = bookingRes[0]?.customerName || "Customer";
    const customerUserId = bookingRes[0]?.userId;
    const bookingDate = bookingRes[0]?.bookingDate || "Scheduled Date";
    const timeSlot = bookingRes[0]?.timeSlot || "Scheduled Slot";

    const [updatedBooking] = await db
      .update(bookings)
      .set({
        workerId,
        companyId: companyUserId,
        status: "assigned",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, requestId))
      .returning();

    // Log Activity
    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "worker_assigned",
      message: `${workerName} has been assigned to ${customerName}'s ${serviceTitle} request.`,
      metadata: { bookingId: requestId, workerId, workerName },
    });

    // Notify Worker
    await db.insert(notifications).values({
      userId: workerId,
      title: "New Job Assignment",
      message: `Your cooperative has assigned you to ${customerName}'s ${serviceTitle} booking.`,
      type: "booking",
      metadata: { bookingId: requestId, companyId: companyUserId },
    });

    // Create Initial Direct Chat Message between Worker and Customer
    if (customerUserId) {
      await db.insert(messages).values({
        senderId: workerId,
        receiverId: customerUserId,
        bookingId: requestId,
        content: `Hello ${customerName}! I have been assigned to your ${serviceTitle} service request. I will arrive as scheduled on ${bookingDate} (${timeSlot}). Please let me know if you have any questions or notes beforehand.`,
      });

      // Notify Customer
      await db.insert(notifications).values({
        userId: customerUserId,
        title: "Worker Assigned to Service Request",
        message: `${workerName} has been assigned to your ${serviceTitle} booking.`,
        type: "booking",
        metadata: { bookingId: requestId, workerId, companyId: companyUserId },
      });
    }

    return {
      success: true,
      message: `${workerName} has been assigned to ${customerName}'s ${serviceTitle} request.`,
      booking: updatedBooking,
    };
  }

  /**
   * 8. Unassign Worker
   */
  static async unassignWorker(
    db: Database,
    companyUserId: string,
    requestId: string
  ) {
    const bookingRes = await db
      .select({ workerId: bookings.workerId })
      .from(bookings)
      .where(eq(bookings.id, requestId))
      .limit(1);

    if (bookingRes.length === 0) {
      throw new Error("Service request not found");
    }

    const previousWorkerId = bookingRes[0].workerId;

    const [updated] = await db
      .update(bookings)
      .set({
        workerId: null,
        status: "pending",
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, requestId))
      .returning();

    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "worker_unassigned",
      message: `Worker unassigned from service request #${requestId.slice(0, 8)}. Status reverted to pending.`,
      metadata: { bookingId: requestId, previousWorkerId },
    });

    return updated;
  }

  /**
   * 9. Company Workers (My Workers) Listing
   */
  static async getWorkers(
    db: Database,
    companyUserId: string,
    filters?: { availability?: string; search?: string }
  ) {
    const enrolled = await db
      .select({
        id: companyWorkers.id,
        workerUserId: companyWorkers.workerUserId,
        status: companyWorkers.status,
        enrolledAt: companyWorkers.enrolledAt,
        name: users.name,
        email: users.email,
        phone: users.phoneNumber,
        profession: workerProfiles.profession,
        experience: workerProfiles.experience,
        profilePictureUrl: workerProfiles.profilePictureUrl,
        isAvailable: workerAvailability.isAvailableManual,
      })
      .from(companyWorkers)
      .innerJoin(users, eq(companyWorkers.workerUserId, users.id))
      .leftJoin(workerProfiles, eq(users.id, workerProfiles.userId))
      .leftJoin(workerAvailability, eq(users.id, workerAvailability.workerId))
      .where(eq(companyWorkers.companyUserId, companyUserId))
      .orderBy(desc(companyWorkers.enrolledAt));

    const enriched = await Promise.all(
      enrolled.map(async (w) => {
        // Rating
        const ratingRes = await db
          .select({
            avg: sql<number | null>`AVG(${reviews.rating})::float`,
            count: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .innerJoin(workerProfiles, eq(reviews.workerProfileId, workerProfiles.id))
          .where(eq(workerProfiles.userId, w.workerUserId));

        const totalRev = ratingRes[0]?.count || 0;
        const avgRating = totalRev > 0 && ratingRes[0]?.avg != null ? Number(ratingRes[0].avg.toFixed(1)) : 0.0;

        // Jobs completed
        const completedRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(bookings)
          .where(
            and(
              eq(bookings.workerId, w.workerUserId),
              eq(bookings.status, "completed")
            )
          );

        // Current active assignment (if any)
        const currentAssignment = await db
          .select({
            id: bookings.id,
            requestNumber: bookings.requestNumber,
            serviceTitle: services.title,
            customerName: users.name,
            status: bookings.status,
            timeSlot: bookings.timeSlot,
          })
          .from(bookings)
          .innerJoin(services, eq(bookings.serviceId, services.id))
          .innerJoin(users, eq(bookings.userId, users.id))
          .where(
            and(
              eq(bookings.workerId, w.workerUserId),
              inArray(bookings.status, ["assigned", "confirmed", "in_progress", "offered"])
            )
          )
          .limit(1);

        const isBusy = currentAssignment.length > 0;

        return {
          id: w.workerUserId,
          enrollmentId: w.id,
          name: w.name,
          email: w.email,
          phone: w.phone,
          profession: w.profession || "General Technician",
          experience: w.experience || 0,
          profilePictureUrl: w.profilePictureUrl,
          rating: avgRating,
          totalReviews: totalRev,
          jobsCompleted: completedRes[0]?.count || 0,
          isAvailable: w.isAvailable ?? true,
          status: isBusy ? "busy" : w.isAvailable ? "available" : "offline",
          currentAssignment: currentAssignment[0] || null,
          enrolledAt: w.enrolledAt,
        };
      })
    );

    let filtered = enriched;
    if (filters?.availability && filters.availability !== "all") {
      filtered = filtered.filter((w) => w.status === filters.availability);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(
        (w) =>
          w.name.toLowerCase().includes(q) ||
          w.profession.toLowerCase().includes(q) ||
          w.phone.includes(q)
      );
    }

    return filtered;
  }

  /**
   * 10. Enroll a Worker into Company
   */
  static async enrollWorker(
    db: Database,
    companyUserId: string,
    workerUserId: string
  ) {
    const polCheck = await this.isCompanyPoliceVerified(db, companyUserId);
    if (!polCheck.isVerified) {
      throw new Error("Company verification pending: Your organization must be approved and cleared by Police Verification before you can hire workers.");
    }

    const workerUser = await db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(eq(users.id, workerUserId))
      .limit(1);

    if (workerUser.length === 0) {
      throw new Error("Worker user not found");
    }

    const existing = await db
      .select()
      .from(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.workerUserId, workerUserId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      if (existing[0].status === "active") {
        throw new Error("Worker is already enrolled in this company");
      }
      const [reactivated] = await db
        .update(companyWorkers)
        .set({ status: "active", enrolledAt: new Date() })
        .where(eq(companyWorkers.id, existing[0].id))
        .returning();
      return reactivated;
    }

    const [enrolled] = await db
      .insert(companyWorkers)
      .values({
        companyUserId,
        workerUserId,
        status: "active",
      })
      .returning();

    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "worker_enrolled",
      message: `Enrolled new skilled worker ${workerUser[0].name} into the cooperative.`,
      metadata: { workerUserId, workerName: workerUser[0].name },
    });

    return enrolled;
  }

  /**
   * 11. Remove Worker from Company
   */
  static async removeWorker(
    db: Database,
    companyUserId: string,
    workerUserId: string
  ) {
    const [deleted] = await db
      .delete(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.workerUserId, workerUserId)
        )
      )
      .returning();

    if (!deleted) {
      throw new Error("Worker enrollment record not found");
    }

    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "worker_removed",
      message: `Worker was removed from the cooperative roster.`,
      metadata: { workerUserId },
    });

    return deleted;
  }

  /**
   * 12. Assignments Page (All Assignments)
   */
  static async getAssignments(
    db: Database,
    companyUserId: string,
    statusFilter?: string
  ) {
    const conditions = [
      eq(bookings.companyId, companyUserId),
      sql`${bookings.workerId} IS NOT NULL`,
    ];

    if (statusFilter && statusFilter !== "all") {
      conditions.push(eq(bookings.status, statusFilter));
    }

    const rows = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceTitle: services.title,
        serviceCategory: services.category,
        customerName: users.name,
        customerPhone: users.phoneNumber,
        workerId: bookings.workerId,
        addressLabel: bookings.addressLabel,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        urgency: bookings.urgency,
        status: bookings.status,
        totalAmount: bookings.totalAmount,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(and(...conditions))
      .orderBy(desc(bookings.createdAt));

    const assignments = await Promise.all(
      rows.map(async (a) => {
        let workerName = "Assigned Worker";
        let workerPhone = "";
        if (a.workerId) {
          const w = await db
            .select({ name: users.name, phone: users.phoneNumber })
            .from(users)
            .where(eq(users.id, a.workerId))
            .limit(1);
          if (w.length > 0) {
            workerName = w[0].name;
            workerPhone = w[0].phone;
          }
        }
        return {
          ...a,
          workerName,
          workerPhone,
        };
      })
    );

    return assignments;
  }

  /**
   * 13. Active Services Page
   */
  static async getActiveServices(db: Database, companyUserId: string) {
    const rows = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceTitle: services.title,
        serviceCategory: services.category,
        customerName: users.name,
        customerPhone: users.phoneNumber,
        workerId: bookings.workerId,
        addressLabel: bookings.addressLabel,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        status: bookings.status, // assigned, confirmed, in_progress
        totalAmount: bookings.totalAmount,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(
        and(
          eq(bookings.companyId, companyUserId),
          inArray(bookings.status, ["assigned", "confirmed", "in_progress"])
        )
      )
      .orderBy(desc(bookings.createdAt));

    const activeServices = await Promise.all(
      rows.map(async (s) => {
        let workerName = "Pending Confirmation";
        let workerPhone = "";
        if (s.workerId) {
          const w = await db
            .select({ name: users.name, phone: users.phoneNumber })
            .from(users)
            .where(eq(users.id, s.workerId))
            .limit(1);
          if (w.length > 0) {
            workerName = w[0].name;
            workerPhone = w[0].phone;
          }
        }
        return {
          ...s,
          assignedWorker: { name: workerName, phone: workerPhone },
        };
      })
    );

    return activeServices;
  }

  /**
   * 14. Worker Performance Analytics
   */
  static async getPerformance(db: Database, companyUserId: string) {
    const enrolled = await db
      .select({ workerUserId: companyWorkers.workerUserId })
      .from(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.status, "active")
        )
      );

    const workerIds = enrolled.map((e) => e.workerUserId);

    if (workerIds.length === 0) {
      return {
        totalJobs: 0,
        completedJobs: 0,
        completionRate: 0,
        averageRating: 5.0,
        activeWorkers: 0,
        topWorkers: [],
      };
    }

    // Total jobs under this company
    const totalJobsRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bookings)
      .where(eq(bookings.companyId, companyUserId));

    const completedJobsRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bookings)
      .where(
        and(
          eq(bookings.companyId, companyUserId),
          eq(bookings.status, "completed")
        )
      );

    const totalJobs = totalJobsRes[0]?.count || 0;
    const completedJobs = completedJobsRes[0]?.count || 0;
    const completionRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 100;

    // Top-performing workers
    const workerStats = await Promise.all(
      workerIds.map(async (workerId) => {
        const userRes = await db
          .select({
            name: users.name,
            profession: workerProfiles.profession,
            profilePictureUrl: workerProfiles.profilePictureUrl,
          })
          .from(users)
          .leftJoin(workerProfiles, eq(users.id, workerProfiles.userId))
          .where(eq(users.id, workerId))
          .limit(1);

        const wJobsRes = await db
          .select({
            total: sql<number>`count(*)::int`,
            completed: sql<number>`count(*) filter (where ${bookings.status} = 'completed')::int`,
          })
          .from(bookings)
          .where(eq(bookings.workerId, workerId));

        const wRatingRes = await db
          .select({
            avg: sql<number | null>`AVG(${reviews.rating})::float`,
            count: sql<number>`count(*)::int`,
          })
          .from(reviews)
          .innerJoin(workerProfiles, eq(reviews.workerProfileId, workerProfiles.id))
          .where(eq(workerProfiles.userId, workerId));

        const wReviewsCount = wRatingRes[0]?.count || 0;
        const wRating = wReviewsCount > 0 && wRatingRes[0]?.avg != null ? Number(wRatingRes[0].avg.toFixed(1)) : 0.0;

        return {
          id: workerId,
          name: userRes[0]?.name || "Worker",
          profession: userRes[0]?.profession || "Technician",
          profilePictureUrl: userRes[0]?.profilePictureUrl,
          totalJobs: wJobsRes[0]?.total || 0,
          completedJobs: wJobsRes[0]?.completed || 0,
          rating: wRating,
          reviewsCount: wReviewsCount,
        };
      })
    );

    workerStats.sort((a, b) => b.completedJobs - a.completedJobs || b.rating - a.rating);

    const ratedWorkers = workerStats.filter((w) => w.reviewsCount > 0);
    const avgRating =
      ratedWorkers.length > 0
        ? Number(
            (
              ratedWorkers.reduce((acc, curr) => acc + curr.rating, 0) /
              ratedWorkers.length
            ).toFixed(1)
          )
        : 0.0;

    return {
      totalJobs,
      completedJobs,
      completionRate,
      averageRating: avgRating,
      activeWorkers: workerIds.length,
      topWorkers: workerStats.slice(0, 5),
    };
  }

  /**
   * 15. Earnings & Financial Ledger
   */
  static async getEarnings(db: Database, companyUserId: string) {
    // Fetch all completed bookings to compute aggregates
    const allCompletedBookings = await db
      .select({
        amount: bookings.totalAmount,
        bookingDate: bookings.bookingDate,
        createdAt: bookings.createdAt,
        serviceTitle: services.title,
        serviceCategory: services.category
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .where(
        and(
          eq(bookings.companyId, companyUserId),
          eq(bookings.status, "completed")
        )
      );

    const totalEarnings = allCompletedBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
    const completedServices = allCompletedBookings.length;

    // Calculate Earnings by Service
    const earningsByServiceMap: Record<string, number> = {};
    allCompletedBookings.forEach(b => {
      const title = b.serviceTitle || 'Others';
      earningsByServiceMap[title] = (earningsByServiceMap[title] || 0) + (b.amount || 0);
    });
    
    const earningsByService = Object.entries(earningsByServiceMap)
      .map(([name, value]) => ({ name, value, pct: totalEarnings ? Math.round((value / totalEarnings) * 100) : 0 }))
      .sort((a, b) => b.value - a.value);

    // Calculate Earnings Trend (last 6 months)
    const today = new Date();
    const trendMap: Record<string, number> = {};
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthStr = d.toLocaleString('en-US', { month: 'short' });
      trendMap[monthStr] = 0;
    }

    allCompletedBookings.forEach(b => {
      const d = new Date(b.createdAt || b.bookingDate);
      if (d && !isNaN(d.getTime())) {
        const monthStr = d.toLocaleString('en-US', { month: 'short' });
        if (trendMap[monthStr] !== undefined) {
          trendMap[monthStr] += (b.amount || 0);
        }
      }
    });
    
    const earningsTrend = Object.entries(trendMap).map(([month, amount]) => ({ month, amount }));

    // Pending payments (in-progress or assigned bookings)
    const pendingRes = await db
      .select({
        pendingAmount: sql<number>`COALESCE(SUM(${bookings.totalAmount}), 0)::int`,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.companyId, companyUserId),
          inArray(bookings.status, ["assigned", "confirmed", "in_progress"])
        )
      );

    // Recent Transactions
    const recentTransactions = await db
      .select({
        id: bookings.id,
        requestNumber: bookings.requestNumber,
        serviceTitle: services.title,
        customerName: users.name,
        amount: bookings.totalAmount,
        bookingDate: bookings.bookingDate,
        status: bookings.status,
        updatedAt: bookings.updatedAt,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(users, eq(bookings.userId, users.id))
      .where(
        and(
          eq(bookings.companyId, companyUserId),
          eq(bookings.status, "completed")
        )
      )
      .orderBy(desc(bookings.updatedAt))
      .limit(8);
    const pendingPayments = pendingRes[0]?.pendingAmount || 0;
    // Estimation for current month
    const thisMonthEarnings = Math.round(totalEarnings * 0.7);

    return {
      totalEarnings,
      thisMonthEarnings,
      pendingPayments,
      completedServices,
      recentTransactions,
      earningsTrend,
      earningsByService,
    };
  }

  /**
   * 16. In-app Notifications
   */
  static async getNotifications(db: Database, companyUserId: string) {
    const list = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, companyUserId))
      .orderBy(desc(notifications.createdAt))
      .limit(30);

    const unreadCount = list.filter((n) => !n.isRead).length;

    return {
      notifications: list,
      unreadCount,
    };
  }

  static async markNotificationRead(
    db: Database,
    companyUserId: string,
    notificationId: string
  ) {
    const [updated] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, notificationId),
          eq(notifications.userId, companyUserId)
        )
      )
      .returning();

    return updated;
  }

  static async markAllNotificationsRead(db: Database, companyUserId: string) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, companyUserId));

    return { success: true, message: "All notifications marked as read" };
  }

  /**
   * 17. Company Settings
   */
  static async getSettings(db: Database, companyUserId: string) {
    return await this.getOrCreateSettings(db, companyUserId);

  }

  static async updateSettings(
    db: Database,
    companyUserId: string,
    data: any
  ) {
    await this.getOrCreateSettings(db, companyUserId);

    const [updated] = await db
      .update(companySettings)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(companySettings.companyUserId, companyUserId))
      .returning();

    return updated;
  }

  /**
   * 18. Get Workers who applied to this company
   */
  static async getApplicants(db: Database, companyUserId: string) {
    const applications = await db
      .select({
        id: workerApplications.id,
        workerUserId: workerApplications.workerUserId,
        companyUserId: workerApplications.companyUserId,
        jobRole: workerApplications.jobRole,
        coverNote: workerApplications.coverNote,
        status: workerApplications.status,
        batchOrderId: workerApplications.batchOrderId,
        policeRequestId: workerApplications.policeRequestId,
        appliedAt: workerApplications.appliedAt,
        workerName: users.name,
        email: users.email,
        phone: users.phoneNumber,
        profession: workerProfiles.profession,
        experience: workerProfiles.experience,
        profilePictureUrl: workerProfiles.profilePictureUrl,
        city: sql<string>`COALESCE(${workerProfiles.address}->>'city', 'Chandigarh')`,
        state: sql<string>`COALESCE(${workerProfiles.address}->>'state', 'Chandigarh (UT)')`,
      })
      .from(workerApplications)
      .innerJoin(users, eq(workerApplications.workerUserId, users.id))
      .leftJoin(workerProfiles, eq(users.id, workerProfiles.userId))
      .where(eq(workerApplications.companyUserId, companyUserId))
      .orderBy(desc(workerApplications.appliedAt));

    // Also get verification records for these applications
    const isPoliceVerificationRequired = await AdminService.isPoliceVerificationRequired(db);

    const enriched = await Promise.all(
      applications.map(async (app) => {
        let policeStatus = "not_submitted";
        let policeRemarks = "";
        let verifiedAt = null;

        if (app.policeRequestId) {
          const [ver] = await db
            .select()
            .from(policeWorkerVerifications)
            .where(eq(policeWorkerVerifications.referenceNumber, app.policeRequestId))
            .limit(1);

          if (ver) {
            policeStatus = ver.status; // 'pending' | 'approved' | 'rejected'
            policeRemarks = ver.remarks || ver.rejectionReason || "";
            verifiedAt = ver.verifiedAt;
          }
        }

        return {
          ...app,
          policeStatus,
          policeRemarks,
          verifiedAt,
          canHire: !isPoliceVerificationRequired || policeStatus === "approved" || app.status === "police_verified",
        };
      })
    );

    return enriched;
  }

  /**
   * 19. Send Selected Workers to Police in a single Order/Batch
   */
  static async sendWorkersToPolice(
    db: Database,
    companyUserId: string,
    input: { applicationIds?: string[]; workerUserIds?: string[] }
  ) {
    const polCheck = await this.isCompanyPoliceVerified(db, companyUserId);
    // if (!polCheck.isVerified) {
    //   throw new Error(
    //     "Company verification pending: Your organization must be approved and cleared by Police Verification before you can submit workers for police clearance."
    //   );
    // }

    const [cProfile] = await db
      .select()
      .from(companyProfiles)
      .where(eq(companyProfiles.userId, companyUserId))
      .limit(1);

    const companyName = cProfile?.organizationName || "Hiring Cooperative Society";
    const companyLocation = "Chandigarh Central Division";

    const batchOrderId = `ORD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    const todayStr = new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    let applicationsToProcess: any[] = [];

    if (input.applicationIds && input.applicationIds.length > 0) {
      applicationsToProcess = await db
        .select()
        .from(workerApplications)
        .where(
          and(
            inArray(workerApplications.id, input.applicationIds),
            eq(workerApplications.companyUserId, companyUserId)
          )
        );
    } else if (input.workerUserIds && input.workerUserIds.length > 0) {
      applicationsToProcess = await db
        .select()
        .from(workerApplications)
        .where(
          and(
            inArray(workerApplications.workerUserId, input.workerUserIds),
            eq(workerApplications.companyUserId, companyUserId)
          )
        );
    }

    if (applicationsToProcess.length === 0) {
      throw new Error("No valid applicant workers selected for police verification");
    }

    const createdRequests: any[] = [];

    for (const app of applicationsToProcess) {
      const [workerUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, app.workerUserId))
        .limit(1);

      const [wProfile] = await db
        .select()
        .from(workerProfiles)
        .where(eq(workerProfiles.userId, app.workerUserId))
        .limit(1);

      const randomNum = Math.floor(1000 + Math.random() * 9000);
      const referenceNumber = `WR-${randomNum}`;

      const addr = wProfile?.address;
      const addrStr = addr ? `${addr.line1}, ${addr.city}` : "Sector 22, Chandigarh";
      const cityStr = addr?.city || "Chandigarh";
      const stateStr = addr?.state || "Chandigarh (UT)";

      const [pReq] = await db
        .insert(policeWorkerVerifications)
        .values({
          referenceNumber,
          batchOrderId,
          companyUserId,
          workerUserId: app.workerUserId,
          applicationId: app.id,
          workerName: workerUser?.name || "Skilled Worker",
          phone: workerUser?.phoneNumber || "+91 98765 00000",
          dob: wProfile?.dateOfBirth || "14 May 1994",
          address: addrStr,
          city: cityStr,
          state: stateStr,
          idType: "Aadhaar Card",
          maskedIdNumber: `XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`,
          companyName,
          companyLocation,
          jobRole: app.jobRole || wProfile?.profession || "Technician",
          jobType: "Commercial Workforce Contract",
          requestDate: todayStr,
          status: "pending",
          policeStation: "Sector 22 Central Police Station, Chandigarh",
          stationDistrict: "Chandigarh Central Division",
          remarks: `Submitted in Batch Order ${batchOrderId} by ${companyName}`,
          documents: [
            {
              id: "doc_1",
              title: "National Identity Proof (Aadhaar)",
              type: "Identity Proof",
              status: "Attached",
              filename: `aadhaar_${workerUser?.name?.toLowerCase().replace(/\s+/g, "_") || "worker"}.pdf`,
              date: todayStr,
            },
          ],
        })
        .returning();

      // Update worker_applications status
      await db
        .update(workerApplications)
        .set({
          status: "under_police_verification",
          batchOrderId,
          policeRequestId: referenceNumber,
          updatedAt: new Date(),
        })
        .where(eq(workerApplications.id, app.id));

      createdRequests.push(pReq);
    }

    // Log Activity
    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "police_verification_sent",
      message: `Dispatched ${createdRequests.length} worker(s) to Police Station under Order #${batchOrderId}.`,
      metadata: { batchOrderId, count: createdRequests.length },
    });

    return {
      batchOrderId,
      count: createdRequests.length,
      requests: createdRequests,
      message: `Successfully dispatched ${createdRequests.length} worker(s) to Police Verification under Order ${batchOrderId}`,
    };
  }

  /**
   * 20. Hire a Police-Verified Worker
   */
  static async hireApplicant(db: Database, companyUserId: string, applicationId: string) {
    const isPoliceVerificationRequired = await AdminService.isPoliceVerificationRequired(db);

    if (isPoliceVerificationRequired) {
      const polCheck = await this.isCompanyPoliceVerified(db, companyUserId);
      // if (!polCheck.isVerified) {
      //   throw new Error(
      //     "Company verification pending: Your organization must be approved by Police before you can hire workers."
      //   );
      // }
    }

    const [app] = await db
      .select()
      .from(workerApplications)
      .where(
        and(
          eq(workerApplications.id, applicationId),
          eq(workerApplications.companyUserId, companyUserId)
        )
      )
      .limit(1);

    if (!app) {
      throw new Error("Applicant record not found");
    }

    if (isPoliceVerificationRequired) {
      // Check police clearance
      let isPoliceCleared = app.status === "police_verified";
      if (!isPoliceCleared && app.policeRequestId) {
        const [ver] = await db
          .select()
          .from(policeWorkerVerifications)
          .where(eq(policeWorkerVerifications.referenceNumber, app.policeRequestId))
          .limit(1);

        if (ver?.status === "approved") {
          isPoliceCleared = true;
        }
      }

      if (!isPoliceCleared) {
        throw new Error("Cannot hire worker: Police background clearance is required before hiring.");
      }
    }

    // Check if already enrolled in companyWorkers
    const existing = await db
      .select()
      .from(companyWorkers)
      .where(
        and(
          eq(companyWorkers.companyUserId, companyUserId),
          eq(companyWorkers.workerUserId, app.workerUserId)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(companyWorkers).values({
        companyUserId,
        workerUserId: app.workerUserId,
        status: "active",
      });
    }

    // Update application status
    await db
      .update(workerApplications)
      .set({
        status: "hired",
        updatedAt: new Date(),
      })
      .where(eq(workerApplications.id, applicationId));

    const [workerUser] = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, app.workerUserId))
      .limit(1);

    const workerName = workerUser?.name || "Worker";

    // Activity log
    await db.insert(companyActivityLog).values({
      companyUserId,
      type: "worker_hired",
      message: `Hired police-cleared worker ${workerName} into organization workforce.`,
      metadata: { applicationId, workerUserId: app.workerUserId },
    });

    // Notify worker
    await db.insert(notifications).values({
      userId: app.workerUserId,
      title: "Hired by Cooperative!",
      message: `You have been officially hired into the cooperative workforce following your police verification clearance.`,
      type: "booking",
      metadata: { companyUserId },
    });

    return {
      success: true,
      message: `Worker ${workerName} has been successfully hired into your cooperative.`,
    };
  }
}
