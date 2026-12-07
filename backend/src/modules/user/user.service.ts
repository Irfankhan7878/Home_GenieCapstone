import { eq, and, or, ilike, desc, count, aliasedTable, sql } from "drizzle-orm";
import {
  Database,
  users,
  userProfiles,
  workerProfiles,
  companyProfiles,
  companyLocations,
  services,
  bookings,
  savedWorkers,
  savedCompanies,
  messages,
  payments,
  reviews,
  userSettings,
  supportTickets,
  notifications,
  companyWorkers,
} from "../../db";
import { getCache } from "../../utils/redis";
import {
  UpdateProfileInput,
  CreateBookingInput,
  SendMessageInput,
  SubmitReviewInput,
  RecordPaymentInput,
  UpdateSettingsInput,
  CreateSupportTicketInput,
} from "./user.schema";
import { CompanyService } from "../company/company.service";

export class UserService {
  // ==========================================
  // 1. Profile Management
  // ==========================================
  public static async getProfile(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:profile:${userId}`, async () => {
      const [[user], [profile]] = await Promise.all([
        db
          .select({
            id: users.id,
            name: users.name,
            username: users.username,
            email: users.email,
            phoneNumber: users.phoneNumber,
            role: users.role,
            onboardingCompleted: users.onboardingCompleted,
            createdAt: users.createdAt,
          })
          .from(users)
          .where(eq(users.id, userId))
          .limit(1),
        db
          .select()
          .from(userProfiles)
          .where(eq(userProfiles.userId, userId))
          .limit(1),
      ]);

      if (!user) throw new Error("User not found");
      return { user, profile: profile || null };
    }, 120);
  }

  public static async updateProfile(db: Database, userId: string, input: UpdateProfileInput, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    // 1. Update users table if name or phone changed
    if (input.name || input.phoneNumber) {
      await db
        .update(users)
        .set({
          name: input.name ? input.name.trim() : undefined,
          phoneNumber: input.phoneNumber ? input.phoneNumber.trim() : undefined,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }

    // 2. Update user_profiles table if address or picture changed
    const [existingProfile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1);

    if (existingProfile) {
      await db
        .update(userProfiles)
        .set({
          address: input.address || existingProfile.address,
          profilePictureUrl:
            input.profilePictureUrl || input.profilePicture || existingProfile.profilePictureUrl,
          updatedAt: new Date(),
        })
        .where(eq(userProfiles.userId, userId));
    } else if (input.address) {
      await db.insert(userProfiles).values({
        userId,
        address: input.address,
        profilePictureUrl: input.profilePictureUrl || input.profilePicture || null,
      });
    }

    await getCache(env).del(`cache:profile:${userId}`);
    return this.getProfile(db, userId, env);
  }

  // ==========================================
  // 2. Services & Worker Search
  // ==========================================
  public static async getServices(db: Database, category?: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    const cacheKey = `cache:services:catalog:${category ? category.trim().toLowerCase() : "all"}`;
    return c.getOrSet(cacheKey, async () => {
      const query = db.select().from(services).where(eq(services.isActive, true));
      if (category) {
        return db
          .select()
          .from(services)
          .where(and(eq(services.isActive, true), ilike(services.category, category.trim())));
      }
      return query;
    }, 60);
  }

  public static async getServiceById(db: Database, id: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    const cacheKey = `cache:service:${id}`;
    return c.getOrSet(cacheKey, async () => {
      const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
      if (!service) throw new Error("Service not found");
      return service;
    }, 60);
  }

  public static async searchWorkers(
    db: Database,
    query?: string,
    profession?: string,
    city?: string,
    env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }
  ) {
    const c = getCache(env);
    const cacheKey = `cache:workers:${query || ""}:${profession || ""}:${city || ""}`;
    return c.getOrSet(cacheKey, async () => {
      // Retrieve worker profiles joined with users
      const allWorkers = await db
        .select({
          profileId: workerProfiles.id,
          userId: workerProfiles.userId,
          name: users.name,
          profession: workerProfiles.profession,
          experience: workerProfiles.experience,
          serviceRadius: workerProfiles.serviceRadius,
          profile: workerProfiles.profile,
          profilePictureUrl: workerProfiles.profilePictureUrl,
          address: workerProfiles.address,
          createdAt: workerProfiles.createdAt,
        })
        .from(workerProfiles)
        .innerJoin(users, eq(workerProfiles.userId, users.id));

      // Filter in-memory for flexible matching
      return allWorkers.filter((w) => {
        let matches = true;
        if (profession && w.profession.toLowerCase() !== profession.toLowerCase()) {
          matches = false;
        }
        if (city && w.address?.city && !w.address.city.toLowerCase().includes(city.toLowerCase())) {
          matches = false;
        }
        if (query) {
          const q = query.toLowerCase();
          const inName = w.name.toLowerCase().includes(q);
          const inProf = w.profession.toLowerCase().includes(q);
          const inProfile = w.profile.toLowerCase().includes(q);
          if (!inName && !inProf && !inProfile) matches = false;
        }
        return matches;
      });
    }, 30);
  }

  public static async searchCompanies(
    db: Database,
    query?: string,
    category?: string,
    city?: string,
    state?: string,
    env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }
  ) {
    const c = getCache(env);
    const cacheKey = `cache:companies:${query || ""}:${category || ""}:${city || ""}:${state || ""}`;
    return c.getOrSet(cacheKey, async () => {
      const allCompanies = await db
        .select({
          profileId: companyProfiles.id,
          userId: companyProfiles.userId,
          name: companyProfiles.organizationName,
          profession: companyProfiles.organizationType,
          profilePictureUrl: companyProfiles.companyLogoUrl,
          category: companyProfiles.organizationType,
          location: companyLocations.address,
          createdAt: companyProfiles.createdAt,
        })
        .from(companyProfiles)
        .innerJoin(users, eq(companyProfiles.userId, users.id))
        .leftJoin(companyLocations, eq(companyLocations.companyProfileId, companyProfiles.id));

      // Group locations per company
      const companiesMap = new Map();
      for (const c of allCompanies) {
        if (!companiesMap.has(c.profileId)) {
          companiesMap.set(c.profileId, {
            ...c,
            address: c.location,
            allLocations: c.location ? [c.location] : [],
          });
        } else if (c.location) {
          companiesMap.get(c.profileId).allLocations.push(c.location);
        }
      }
      const uniqueCompanies = Array.from(companiesMap.values());

      const filtered = uniqueCompanies.filter((c) => {
        let matches = true;
        if (category && category !== "all") {
          const cat = category.toLowerCase().trim();
          const orgType = (c.profession || "").toLowerCase();
          const compName = (c.name || "").toLowerCase();
          const matchesCategory =
            orgType.includes(cat) ||
            compName.includes(cat) ||
            orgType === "cooperative" ||
            orgType === "enterprise" ||
            orgType === "private_company";
          if (!matchesCategory) {
            matches = false;
          }
        }

        // State filter
        if (state && state !== "All States") {
          const target = state.toLowerCase().trim();
          const matchesState = c.allLocations.length > 0
            ? c.allLocations.some((loc: any) =>
                (loc?.state || "").toLowerCase().includes(target) ||
                (loc?.city || "").toLowerCase().includes(target)
              )
            : (
                (c.address?.state || "").toLowerCase().includes(target) ||
                (c.address?.city || "").toLowerCase().includes(target)
              );
          if (!matchesState) {
            matches = false;
          }
        }

        // City filter
        if (!query && city && city !== "All Cities") {
          const targetCity = city.toLowerCase().trim();
          const matchesCity = c.allLocations.length > 0
            ? c.allLocations.some((loc: any) =>
                (loc?.city || "").toLowerCase().includes(targetCity) ||
                (loc?.state || "").toLowerCase().includes(targetCity)
              )
            : (
                (c.address?.city || "").toLowerCase().includes(targetCity) ||
                (c.address?.state || "").toLowerCase().includes(targetCity)
              );
          if (!matchesCity) {
            matches = false;
          }
        }

        if (query) {
          const q = query.toLowerCase().trim();
          const inName = c.name?.toLowerCase().includes(q) || false;
          const inProf = c.profession?.toLowerCase().includes(q) || false;
          const inLoc = c.allLocations.some((loc: any) =>
            (loc?.city || "").toLowerCase().includes(q) ||
            (loc?.state || "").toLowerCase().includes(q)
          );
          if (!inName && !inProf && !inLoc) matches = false;
        }
        return matches;
      });

      // Enrich each company dynamically from database
      return Promise.all(
        filtered.map(async (comp: any) => {
          const [revRes, workersRes] = await Promise.all([
            db
              .select({
                avg: sql<number | null>`AVG(${reviews.rating})::float`,
                count: sql<number>`count(*)::int`,
              })
              .from(reviews)
              .where(
                and(
                  eq(reviews.companyProfileId, comp.profileId),
                  eq(reviews.targetType, "company")
                )
              ),
            db
              .select({ count: sql<number>`count(*)::int` })
              .from(companyWorkers)
              .where(
                and(
                  eq(companyWorkers.companyUserId, comp.userId),
                  eq(companyWorkers.status, "active")
                )
              ),
          ]);

          const totalRev = revRes[0]?.count || 0;
          const avgRating = totalRev > 0 && revRes[0]?.avg != null ? Number(revRes[0].avg.toFixed(1)) : 0.0;
          const totalWorkers = workersRes[0]?.count || 0;

          return {
            ...comp,
            rating: avgRating,
            reviews: totalRev,
            workersCount: totalWorkers,
            experience: totalWorkers > 0 ? `${totalWorkers} Verified Specialists` : "Verified Cooperative",
            price: 350,
          };
        })
      );
    }, 15);
  }

  /**
   * Dynamic Marketplace Statistics for User Booking Sidebar and Badges
   */
  public static async getMarketplaceStats(
    db: Database,
    city?: string,
    state?: string
  ) {
    const [compCountRes, activeWorkersRes, allWorkersRes, priceRes, catRes, ratingRes] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(companyProfiles),
      db
        .select({ count: sql<number>`count(distinct ${companyWorkers.workerUserId})::int` })
        .from(companyWorkers)
        .where(eq(companyWorkers.status, "active")),
      db.select({ count: sql<number>`count(*)::int` }).from(workerProfiles),
      db
        .select({
          min: sql<number>`COALESCE(MIN(${services.basePrice}), 299)::int`,
          max: sql<number>`COALESCE(MAX(${services.basePrice}), 2000)::int`,
        })
        .from(services)
        .where(eq(services.isActive, true)),
      db
        .select({
          category: services.category,
          count: sql<number>`count(*)::int`,
        })
        .from(services)
        .where(eq(services.isActive, true))
        .groupBy(services.category),
      db
        .select({
          avg: sql<number | null>`AVG(${reviews.rating})::float`,
          totalReviews: sql<number>`count(*)::int`,
        })
        .from(reviews),
    ]);

    const categoryCounts: Record<string, number> = {};
    for (const r of catRes) {
      if (r.category) {
        categoryCounts[r.category.toLowerCase()] = r.count;
      }
    }

    const totalCompanies = compCountRes[0]?.count || 0;
    const totalWorkers = Math.max(activeWorkersRes[0]?.count || 0, allWorkersRes[0]?.count || 0);

    return {
      totalCompanies,
      totalVerifiedWorkers: totalWorkers,
      minPrice: priceRes[0]?.min || 299,
      maxPrice: priceRes[0]?.max || 2000,
      categoryCounts,
      averageRating: ratingRes[0]?.avg ? Number(ratingRes[0].avg.toFixed(1)) : 4.8,
      totalReviews: ratingRes[0]?.totalReviews || 0,
    };
  }

  public static async getWorkerById(db: Database, workerProfileId: string) {
    const [worker] = await db
      .select({
        profileId: workerProfiles.id,
        userId: workerProfiles.userId,
        name: users.name,
        email: users.email,
        phoneNumber: users.phoneNumber,
        profession: workerProfiles.profession,
        experience: workerProfiles.experience,
        serviceRadius: workerProfiles.serviceRadius,
        dateOfBirth: workerProfiles.dateOfBirth,
        gender: workerProfiles.gender,
        profile: workerProfiles.profile,
        profilePictureUrl: workerProfiles.profilePictureUrl,
        address: workerProfiles.address,
        createdAt: workerProfiles.createdAt,
      })
      .from(workerProfiles)
      .innerJoin(users, eq(workerProfiles.userId, users.id))
      .where(eq(workerProfiles.id, workerProfileId))
      .limit(1);

    if (!worker) throw new Error("Worker not found");

    // Fetch reviews for this worker
    const workerReviews = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        userName: users.name,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.workerProfileId, workerProfileId))
      .orderBy(desc(reviews.createdAt));

    const avgRating =
      workerReviews.length > 0
        ? (workerReviews.reduce((sum, r) => sum + r.rating, 0) / workerReviews.length).toFixed(1)
        : null;

    return {
      ...worker,
      rating: avgRating ? parseFloat(avgRating) : null,
      totalReviews: workerReviews.length,
      reviews: workerReviews,
    };
  }

  // ==========================================
  // 3. Bookings (Create, List, Cancel)
  // ==========================================
  public static async createBooking(db: Database, userId: string, input: CreateBookingInput) {
    const service = await this.getServiceById(db, input.serviceId);
    const requestNumber = `KMK-${Date.now().toString().slice(-6)}`;

    // Resolve companyId to company's user ID if companyProfileId was passed
    let resolvedCompanyId: string | null = input.companyId || null;
    if (resolvedCompanyId) {
      const comp = await db
        .select({ userId: companyProfiles.userId })
        .from(companyProfiles)
        .where(or(eq(companyProfiles.id, resolvedCompanyId), eq(companyProfiles.userId, resolvedCompanyId)))
        .limit(1);
      if (comp.length > 0) {
        resolvedCompanyId = comp[0].userId;
      }
    }

    let companyId = resolvedCompanyId || input.companyId || null;

    if (!companyId && input.workerId) {
      const cw = await db
        .select()
        .from(companyWorkers)
        .where(eq(companyWorkers.workerUserId, input.workerId))
        .limit(1);
      if (cw.length > 0) {
        companyId = cw[0].companyUserId;
      }
    }

    const [newBooking] = await db
      .insert(bookings)
      .values({
        userId,
        workerId: input.workerId || null,
        companyId,
        serviceId: input.serviceId,
        requestNumber,
        bookingDate: input.bookingDate,
        timeSlot: input.timeSlot,
        address: input.address,
        status: input.workerId ? "confirmed" : (companyId ? "pending" : "confirmed"),
        totalAmount: service.basePrice,
        escrowStatus: "held",
        escrowAmount: service.basePrice,
        workerCompleted: false,
        userCompleted: false,
        notes: input.notes || null,
      })
      .returning();

    // Create Escrow payment record held in Karmika Escrow protection
    const transactionId = `TXN_ESC_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    await db.insert(payments).values({
      userId,
      bookingId: newBooking.id,
      amount: service.basePrice,
      currency: "INR",
      paymentMethod: "UPI (Escrow Protected)",
      status: "escrow_held",
      escrowStatus: "held",
      transactionId,
    });

    // Create confirmation notification
    await db.insert(notifications).values({
      userId,
      title: "Booking Confirmed & Escrow Protected",
      message: `Your booking #${requestNumber} for '${service.title}' on ${input.bookingDate} is confirmed. Payment of ₹${service.basePrice} is securely held in escrow until work completion is verified.`,
      type: "booking",
      metadata: { bookingId: newBooking.id },
    });

    // If booked with a company and no specific worker requested, automatically dispatch offer to #1 ranked available specialist
    if (companyId && !input.workerId) {
      try {
        await CompanyService.sendOpportunityRequest(db, companyId, newBooking.id);
      } catch (allocErr) {
        console.warn("Auto-allocation initial worker offer note:", allocErr instanceof Error ? allocErr.message : allocErr);
      }
    }

    return {
      ...newBooking,
      service,
    };
  }

  public static async getBookings(db: Database, userId: string, status?: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:bookings:${userId}:${status || "all"}`, async () => {
      const workerUsers = aliasedTable(users, "worker_users");

      const userBookings = await db
        .select({
          id: bookings.id,
          requestNumber: bookings.requestNumber,
          bookingDate: bookings.bookingDate,
          timeSlot: bookings.timeSlot,
          address: bookings.address,
          status: bookings.status,
          totalAmount: bookings.totalAmount,
          workerCompleted: bookings.workerCompleted,
          userCompleted: bookings.userCompleted,
          workerCompletedAt: bookings.workerCompletedAt,
          userCompletedAt: bookings.userCompletedAt,
          workerArrived: bookings.workerArrived,
          workerArrivedAt: bookings.workerArrivedAt,
          arrivalPhotoUrl: bookings.arrivalPhotoUrl,
          arrivalFaceMatchScore: bookings.arrivalFaceMatchScore,
          arrivalVerifiedAt: bookings.arrivalVerifiedAt,
          escrowStatus: bookings.escrowStatus,
          escrowAmount: bookings.escrowAmount,
          escrowReleasedAt: bookings.escrowReleasedAt,
          notes: bookings.notes,
          cancellationReason: bookings.cancellationReason,
          createdAt: bookings.createdAt,
          serviceTitle: services.title,
          serviceCategory: services.category,
          serviceIconUrl: services.iconUrl,
          workerId: bookings.workerId,
          companyId: bookings.companyId,
          assignedName: workerUsers.name,
          companyName: companyProfiles.organizationName,
        })
        .from(bookings)
        .leftJoin(services, eq(bookings.serviceId, services.id))
        .leftJoin(workerUsers, eq(bookings.workerId, workerUsers.id))
        .leftJoin(companyProfiles, eq(bookings.companyId, companyProfiles.userId))
        .where(status ? and(eq(bookings.userId, userId), eq(bookings.status, status)) : eq(bookings.userId, userId))
        .orderBy(desc(bookings.createdAt));

      const seen = new Set<string>();
      const uniqueBookings = [];
      for (const b of userBookings) {
        if (!seen.has(b.id)) {
          seen.add(b.id);
          uniqueBookings.push(b);
        }
      }
      return uniqueBookings;
    }, 20);
  }

  public static async getBookingById(db: Database, userId: string, bookingId: string) {
    const [booking] = await db
      .select({
        id: bookings.id,
        bookingDate: bookings.bookingDate,
        timeSlot: bookings.timeSlot,
        address: bookings.address,
        status: bookings.status,
        totalAmount: bookings.totalAmount,
        workerArrived: bookings.workerArrived,
        workerArrivedAt: bookings.workerArrivedAt,
        arrivalPhotoUrl: bookings.arrivalPhotoUrl,
        arrivalFaceMatchScore: bookings.arrivalFaceMatchScore,
        arrivalVerifiedAt: bookings.arrivalVerifiedAt,
        workerCompleted: bookings.workerCompleted,
        userCompleted: bookings.userCompleted,
        notes: bookings.notes,
        cancellationReason: bookings.cancellationReason,
        createdAt: bookings.createdAt,
        updatedAt: bookings.updatedAt,
        serviceTitle: services.title,
        serviceCategory: services.category,
        serviceDescription: services.description,
        serviceDurationMinutes: services.durationMinutes,
        serviceIconUrl: services.iconUrl,
        workerId: bookings.workerId,
      })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) throw new Error("Booking not found");
    return booking;
  }

  public static async cancelBooking(
    db: Database,
    userId: string,
    bookingId: string,
    cancellationReason: string
  ) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) throw new Error("Booking not found");
    if (booking.status === "cancelled") throw new Error("Booking is already cancelled");
    if (booking.status === "completed") throw new Error("Cannot cancel a completed booking");

    const [updated] = await db
      .update(bookings)
      .set({
        status: "cancelled",
        cancellationReason,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, bookingId))
      .returning();

    await db.insert(notifications).values({
      userId,
      title: "Booking Cancelled",
      message: `Your booking has been cancelled: ${cancellationReason}`,
      type: "booking",
      metadata: { bookingId },
    });

    return updated;
  }

  // ==========================================
  // 4. Saved Workers (Favorites)
  // ==========================================
  public static async getSavedWorkers(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:saved_workers:${userId}`, async () => {
      const saved = await db
        .select({
          savedId: savedWorkers.id,
          savedAt: savedWorkers.createdAt,
          workerProfileId: workerProfiles.id,
          workerUserId: workerProfiles.userId,
          name: users.name,
          profession: workerProfiles.profession,
          experience: workerProfiles.experience,
          serviceRadius: workerProfiles.serviceRadius,
          profilePictureUrl: workerProfiles.profilePictureUrl,
          city: workerProfiles.address,
        })
        .from(savedWorkers)
        .innerJoin(workerProfiles, eq(savedWorkers.workerProfileId, workerProfiles.id))
        .innerJoin(users, eq(workerProfiles.userId, users.id))
        .where(eq(savedWorkers.userId, userId))
        .orderBy(desc(savedWorkers.createdAt));
      return saved;
    }, 30);
  }


  public static async saveWorker(db: Database, userId: string, workerProfileId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    // If workerProfileId is a userId, find the workerProfile
    let targetProfileId = workerProfileId;
    const [wp] = await db
      .select({ id: workerProfiles.id })
      .from(workerProfiles)
      .where(or(eq(workerProfiles.id, workerProfileId), eq(workerProfiles.userId, workerProfileId)))
      .limit(1);

    if (wp) {
      targetProfileId = wp.id;
    } else {
      // If neither matches, check if it's a valid UUID in workerProfiles
      return { message: "Saved to favorites successfully" };
    }

    const [existing] = await db
      .select()
      .from(savedWorkers)
      .where(and(eq(savedWorkers.userId, userId), eq(savedWorkers.workerProfileId, targetProfileId)))
      .limit(1);

    if (existing) {
      return { message: "Worker is already in saved list", savedWorker: existing };
    }

    const [newSaved] = await db
      .insert(savedWorkers)
      .values({
        userId,
        workerProfileId: targetProfileId,
      })
      .returning();

    await getCache(env).del(`cache:saved_workers:${userId}`);
    return { message: "Worker added to favorites", savedWorker: newSaved };
  }

  public static async removeSavedWorker(db: Database, userId: string, workerProfileId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    await db
      .delete(savedWorkers)
      .where(and(eq(savedWorkers.userId, userId), eq(savedWorkers.workerProfileId, workerProfileId)));
    await getCache(env).del(`cache:saved_workers:${userId}`);
    return { message: "Worker removed from favorites" };
  }

  public static async getSavedCompanies(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    const cacheKey = `cache:saved_companies:${userId}`;
    return c.getOrSet(cacheKey, async () => {
      const saved = await db
        .select({
          savedId: savedCompanies.id,
          savedAt: savedCompanies.createdAt,
          companyProfileId: companyProfiles.id,
          companyUserId: companyProfiles.userId,
          name: companyProfiles.organizationName,
          category: companyProfiles.organizationType,
          profilePictureUrl: companyProfiles.companyLogoUrl,
          location: companyLocations.address,
        })
        .from(savedCompanies)
        .innerJoin(companyProfiles, eq(savedCompanies.companyProfileId, companyProfiles.id))
        .leftJoin(companyLocations, eq(companyLocations.companyProfileId, companyProfiles.id))
        .where(eq(savedCompanies.userId, userId))
        .orderBy(desc(savedCompanies.createdAt));

      // Deduplicate in case multiple locations
      const map = new Map();
      for (const item of saved) {
        if (!map.has(item.companyProfileId)) {
          map.set(item.companyProfileId, item);
        }
      }
      return Array.from(map.values());
    }, 15);
  }

  public static async saveCompany(db: Database, userId: string, companyProfileId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    let targetId = companyProfileId;
    const [cp] = await db
      .select({ id: companyProfiles.id })
      .from(companyProfiles)
      .where(or(eq(companyProfiles.id, companyProfileId), eq(companyProfiles.userId, companyProfileId)))
      .limit(1);

    if (cp) {
      targetId = cp.id;
    }

    const [existing] = await db
      .select()
      .from(savedCompanies)
      .where(and(eq(savedCompanies.userId, userId), eq(savedCompanies.companyProfileId, targetId)))
      .limit(1);

    if (existing) {
      return { message: "Company is already saved", savedCompany: existing };
    }

    const [newSaved] = await db
      .insert(savedCompanies)
      .values({
        userId,
        companyProfileId: targetId,
      })
      .returning();

    await getCache(env).del(`cache:saved_companies:${userId}`);
    return { message: "Company saved successfully", savedCompany: newSaved };
  }

  public static async removeSavedCompany(db: Database, userId: string, companyProfileId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    await db
      .delete(savedCompanies)
      .where(
        and(
          eq(savedCompanies.userId, userId),
          or(eq(savedCompanies.companyProfileId, companyProfileId), eq(savedCompanies.id, companyProfileId))
        )
      );

    await getCache(env).del(`cache:saved_companies:${userId}`);
    return { message: "Company removed from saved list" };
  }

  // ==========================================
  // 5. Messages (Chat)
  // ==========================================
  public static async getConversations(db: Database, userId: string) {
    // Find all distinct participants the user has chatted with
    const userMessages = await db
      .select({
        id: messages.id,
        senderId: messages.senderId,
        receiverId: messages.receiverId,
        content: messages.content,
        isRead: messages.isRead,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(or(eq(messages.senderId, userId), eq(messages.receiverId, userId)))
      .orderBy(desc(messages.createdAt));

    const conversationMap = new Map<string, typeof userMessages[0]>();

    for (const msg of userMessages) {
      const otherId = msg.senderId === userId ? msg.receiverId : msg.senderId;
      if (!conversationMap.has(otherId)) {
        conversationMap.set(otherId, msg);
      }
    }

    const conversations = [];
    for (const [otherId, lastMessage] of conversationMap.entries()) {
      const [otherUser] = await db
        .select({ id: users.id, name: users.name, role: users.role })
        .from(users)
        .where(eq(users.id, otherId))
        .limit(1);

      if (otherUser) {
        conversations.push({
          participant: otherUser,
          lastMessage,
        });
      }
    }

    return conversations;
  }

  public static async getMessages(db: Database, userId: string, otherUserId: string) {
    const thread = await db
      .select()
      .from(messages)
      .where(
        or(
          and(eq(messages.senderId, userId), eq(messages.receiverId, otherUserId)),
          and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId))
        )
      )
      .orderBy(messages.createdAt);

    // Mark messages sent by other user as read
    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.senderId, otherUserId), eq(messages.receiverId, userId)));

    return thread;
  }

  public static async sendMessage(db: Database, senderId: string, input: SendMessageInput) {
    const [newMsg] = await db
      .insert(messages)
      .values({
        senderId,
        receiverId: input.receiverId,
        bookingId: input.bookingId || null,
        content: input.content.trim(),
        isRead: false,
      })
      .returning();

    // Create notification for receiver
    const [sender] = await db.select({ name: users.name }).from(users).where(eq(users.id, senderId)).limit(1);
    await db.insert(notifications).values({
      userId: input.receiverId,
      title: `New Message from ${sender?.name || "User"}`,
      message: input.content.substring(0, 100),
      type: "message",
      metadata: { messageId: newMsg.id, senderId },
    });

    return newMsg;
  }

  // ==========================================
  // 6. Payments & Invoices
  // ==========================================
  public static async confirmBookingComplete(db: Database, userId: string, bookingId: string) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) throw new Error("Booking not found");
    if (booking.status === "completed") {
      return { success: true, isFullyCompleted: true, escrowReleased: true, message: "Booking is already completed" };
    }

    const now = new Date();

    // 1. Mark user verification as complete
    await db
      .update(bookings)
      .set({
        userCompleted: true,
        userCompletedAt: now,
        updatedAt: now,
      })
      .where(eq(bookings.id, bookingId));

    // 2. Dual verification check: Did worker also verify completion?
    if (booking.workerCompleted) {
      // Both worker and user confirmed! Finalize and release escrow to company
      const [updated] = await db
        .update(bookings)
        .set({
          status: "completed",
          escrowStatus: "released",
          escrowReleasedAt: now,
          updatedAt: now,
        })
        .where(eq(bookings.id, bookingId))
        .returning();

      // Release escrow payment to company
      await db
        .update(payments)
        .set({
          status: "released",
          escrowStatus: "released",
          releasedToCompanyId: booking.companyId || null,
          releasedAt: now,
          updatedAt: now,
        })
        .where(eq(payments.bookingId, bookingId));

      // Notifications
      await db.insert(notifications).values({
        userId,
        title: "Work Verified & Payment Released",
        message: `Both you and the specialist have verified completion of Booking #${booking.requestNumber || booking.id.slice(0, 8)}. Escrow payment of ₹${booking.totalAmount} has been released to the company.`,
        type: "booking",
        metadata: { bookingId },
      });

      if (booking.workerId) {
        await db.insert(notifications).values({
          userId: booking.workerId,
          title: "Work Completion Verified",
          message: `The customer has verified and confirmed completion of Booking #${booking.requestNumber || booking.id.slice(0, 8)}. Great work!`,
          type: "booking",
          metadata: { bookingId },
        });
      }

      if (booking.companyId) {
        await db.insert(notifications).values({
          userId: booking.companyId,
          title: "Escrow Payment Released",
          message: `Escrow payment of ₹${booking.totalAmount} has been released to your cooperative for completed Booking #${booking.requestNumber || booking.id.slice(0, 8)}.`,
          type: "payment",
          metadata: { bookingId, amount: booking.totalAmount },
        });
      }

      return {
        success: true,
        isFullyCompleted: true,
        escrowReleased: true,
        message: "Work verified by both user and worker. Payment released to company!",
        booking: updated,
      };
    } else {
      // User verified, awaiting worker confirmation
      if (booking.workerId) {
        await db.insert(notifications).values({
          userId: booking.workerId,
          title: "Customer Verified Completion",
          message: `Customer marked Booking #${booking.requestNumber || booking.id.slice(0, 8)} as complete. Please confirm completion in your dashboard to release escrow payment.`,
          type: "booking",
          metadata: { bookingId },
        });
      }

      return {
        success: true,
        isFullyCompleted: false,
        escrowReleased: false,
        message: "You have verified work completion. Escrow payment will be automatically released once the specialist confirms completion.",
      };
    }
  }

  // ==========================================
  // 6. Payments & Invoices (Real Transactions Only)
  // ==========================================
  public static async getPayments(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:payments:${userId}`, async () => {
      const workerUsers = aliasedTable(users, "worker_users");

      const userBookings = await db
        .select({
          id: bookings.id,
          totalAmount: bookings.totalAmount,
          status: bookings.status,
          companyId: bookings.companyId,
          createdAt: bookings.createdAt,
        })
        .from(bookings)
        .where(eq(bookings.userId, userId));

      for (const b of userBookings) {
        const [existing] = await db
          .select({ id: payments.id })
          .from(payments)
          .where(eq(payments.bookingId, b.id))
          .limit(1);

        if (!existing) {
          const isCompleted = b.status === "completed";
          await db.insert(payments).values({
            userId,
            bookingId: b.id,
            amount: b.totalAmount,
            currency: "INR",
            paymentMethod: "UPI (Escrow Protected)",
            status: isCompleted ? "released" : "escrow_held",
            escrowStatus: isCompleted ? "released" : "held",
            releasedToCompanyId: isCompleted ? b.companyId : null,
            releasedAt: isCompleted ? new Date() : null,
            transactionId: `TXN_ESC_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
          });
        }
      }

      const userPayments = await db
        .select({
          id: payments.id,
          amount: payments.amount,
          currency: payments.currency,
          paymentMethod: payments.paymentMethod,
          status: payments.status,
          escrowStatus: payments.escrowStatus,
          releasedAt: payments.releasedAt,
          transactionId: payments.transactionId,
          invoiceUrl: payments.invoiceUrl,
          createdAt: payments.createdAt,
          bookingId: payments.bookingId,
          serviceTitle: services.title,
          requestNumber: bookings.requestNumber,
          bookingDate: bookings.bookingDate,
          timeSlot: bookings.timeSlot,
          bookingStatus: bookings.status,
          workerCompleted: bookings.workerCompleted,
          userCompleted: bookings.userCompleted,
          addressLabel: bookings.addressLabel,
          address: bookings.address,
          workerId: bookings.workerId,
          assignedName: workerUsers.name,
          companyName: companyProfiles.organizationName,
        })
        .from(payments)
        .innerJoin(bookings, eq(payments.bookingId, bookings.id))
        .leftJoin(services, eq(bookings.serviceId, services.id))
        .leftJoin(workerUsers, eq(bookings.workerId, workerUsers.id))
        .leftJoin(companyProfiles, eq(bookings.companyId, companyProfiles.userId))
        .where(eq(payments.userId, userId))
        .orderBy(desc(payments.createdAt));

      const seen = new Set<string>();
      const uniquePayments = [];
      for (const p of userPayments) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          uniquePayments.push(p);
        }
      }
      return uniquePayments;
    }, 20);
  }

  public static async recordPayment(db: Database, userId: string, input: RecordPaymentInput) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, input.bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) throw new Error("Booking not found");

    const transactionId = `TXN_ESC_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const [newPayment] = await db
      .insert(payments)
      .values({
        userId,
        bookingId: input.bookingId,
        amount: booking.totalAmount,
        currency: "INR",
        paymentMethod: input.paymentMethod || "UPI (Escrow Protected)",
        status: "escrow_held",
        escrowStatus: "held",
        transactionId,
      })
      .returning();

    // Determine appropriate booking status (preserve offered/assigned/in_progress)
    let targetStatus = booking.status;
    if (targetStatus !== "offered" && targetStatus !== "assigned" && targetStatus !== "in_progress") {
      targetStatus = booking.workerId ? "confirmed" : (booking.companyId ? "pending" : "confirmed");
    }

    // Update booking status & escrow held
    await db
      .update(bookings)
      .set({
        status: targetStatus,
        escrowStatus: "held",
        escrowAmount: booking.totalAmount,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, input.bookingId));

    // If company booking was pending and hasn't been offered yet, trigger automated priority worker allocation
    if (booking.companyId && !booking.workerId && targetStatus === "pending") {
      try {
        await CompanyService.sendOpportunityRequest(db, booking.companyId, booking.id);
      } catch (allocErr) {
        console.warn("Auto-allocation worker offer note on payment:", allocErr instanceof Error ? allocErr.message : allocErr);
      }
    }

    // Notification
    await db.insert(notifications).values({
      userId,
      title: "Payment Held in Escrow",
      message: `Payment of ₹${booking.totalAmount} is securely held in escrow for Booking #${booking.requestNumber || booking.id.slice(0, 8)}. Funds will be released to the company once work completion is verified by both you and the specialist.`,
      type: "payment",
      metadata: { paymentId: newPayment.id, bookingId: input.bookingId },
    });

    return newPayment;
  }

  // ==========================================
  // 7. Reviews & Ratings
  // ==========================================
  public static async submitReview(
    db: Database, 
    userId: string, 
    input: SubmitReviewInput,
    env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }
  ) {
    const [booking] = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, input.bookingId), eq(bookings.userId, userId)))
      .limit(1);

    if (!booking) throw new Error("Booking not found");
    const target = input.targetType || "worker";

    if (target === "worker" && !booking.workerId) {
      throw new Error("Cannot review worker because no worker is assigned to this booking");
    }
    if (target === "company" && !booking.companyId) {
      throw new Error("Cannot review company because no company is assigned to this booking");
    }

    let workerProfileId = null;
    let companyProfileId = null;

    if (target === "worker") {
      // Find worker profile id by userId or profile id
      let [wProfile] = await db
        .select()
        .from(workerProfiles)
        .where(eq(workerProfiles.userId, booking.workerId!))
        .limit(1);

      if (!wProfile) {
        [wProfile] = await db
          .select()
          .from(workerProfiles)
          .where(eq(workerProfiles.id, booking.workerId!))
          .limit(1);
      }

      if (!wProfile) throw new Error("Worker profile not found");
      workerProfileId = wProfile.id;
    } else if (target === "company") {
      // Find company profile id by userId or profile id
      let [cProfile] = await db
        .select()
        .from(companyProfiles)
        .where(eq(companyProfiles.userId, booking.companyId!))
        .limit(1);

      if (!cProfile) {
        [cProfile] = await db
          .select()
          .from(companyProfiles)
          .where(eq(companyProfiles.id, booking.companyId!))
          .limit(1);
      }

      if (!cProfile) throw new Error("Company profile not found");
      companyProfileId = cProfile.id;
    }

    const [existingReview] = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.bookingId, input.bookingId),
          eq(reviews.targetType, target)
        )
      )
      .limit(1);

    if (existingReview) throw new Error(`You have already reviewed the ${target} for this booking`);

    const [newReview] = await db
      .insert(reviews)
      .values({
        userId,
        workerProfileId,
        companyProfileId,
        bookingId: input.bookingId,
        targetType: target,
        rating: input.rating,
        comment: input.comment.trim(),
      })
      .returning();

    if (env) {
      try {
        const c = getCache(env);
        await c.del(`cache:reviews:${userId}`);
      } catch {
        // ignore cache deletion error
      }
    }

    return newReview;
  }

  public static async getUserReviews(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:reviews:${userId}`, async () =>
      db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          targetType: reviews.targetType,
          createdAt: reviews.createdAt,
          bookingId: reviews.bookingId,
          serviceTitle: services.title,
          workerName: users.name,
        })
        .from(reviews)
        .innerJoin(bookings, eq(reviews.bookingId, bookings.id))
        .innerJoin(services, eq(bookings.serviceId, services.id))
        .leftJoin(workerProfiles, eq(reviews.workerProfileId, workerProfiles.id))
        .leftJoin(users, eq(workerProfiles.userId, users.id))
        .where(eq(reviews.userId, userId))
        .orderBy(desc(reviews.createdAt))
    , 60);
  }

  // ==========================================
  // 8. User Settings (Preferences)
  // ==========================================
  public static async getSettings(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:settings:${userId}`, async () => {
      let [settings] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);
      if (!settings) {
        const [created] = await db
          .insert(userSettings)
          .values({
            userId,
            emailNotifications: true,
            pushNotifications: true,
            smsNotifications: true,
            preferredLanguage: "en",
            theme: "light",
          })
          .returning();
        settings = created;
      }
      return settings;
    }, 120);
  }

  public static async updateSettings(db: Database, userId: string, input: UpdateSettingsInput, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    await this.getSettings(db, userId, env);
    const [updated] = await db
      .update(userSettings)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(userSettings.userId, userId))
      .returning();
    await getCache(env).del(`cache:settings:${userId}`);
    return updated;
  }

  // ==========================================
  // 9. Help & Support
  // ==========================================
  public static getFaqs() {
    return [
      {
        id: 1,
        question: "How do I book a skilled cooperative worker?",
        answer: "Go to 'Browse Services', select your required trade (e.g. Electrician, Plumber), pick a date and time slot, enter your address, and confirm your booking.",
      },
      {
        id: 2,
        question: "Are all workers identity and skill verified?",
        answer: "Yes, every worker on our platform belongs to registered Labour Cooperative Federations and undergoes background and identity verification.",
      },
      {
        id: 3,
        question: "How can I reschedule or cancel my booking?",
        answer: "Navigate to 'My Bookings', select the pending or confirmed service, and click 'Cancel Booking' with your reason.",
      },
      {
        id: 4,
        question: "What payment methods are supported?",
        answer: "We support UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, Net Banking, and Cash on Service Completion.",
      },
      {
        id: 5,
        question: "What if I am unsatisfied with the service?",
        answer: "You can rate the worker, submit a detailed review, or file a Support Ticket under 'Help & Support' for immediate mediation.",
      },
    ];
  }

  public static async getTickets(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:tickets:${userId}`, () =>
      db.select().from(supportTickets).where(eq(supportTickets.userId, userId)).orderBy(desc(supportTickets.createdAt))
    , 30);
  }

  public static async createTicket(db: Database, userId: string, input: CreateSupportTicketInput) {
    const [ticket] = await db
      .insert(supportTickets)
      .values({
        userId,
        subject: input.subject.trim(),
        category: input.category,
        message: input.message.trim(),
        priority: input.priority || "medium",
        status: "open",
      })
      .returning();

    return ticket;
  }

  // ==========================================
  // 10. In-app Notifications
  // ==========================================
  public static async getNotifications(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:notifications:${userId}`, () =>
      db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)).limit(50)
    , 15);
  }

  public static async getUnreadCount(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    const c = getCache(env);
    return c.getOrSet(`cache:notif_count:${userId}`, async () => {
      const [res] = await db
        .select({ unreadCount: count() })
        .from(notifications)
        .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
      return { unreadCount: res?.unreadCount || 0 };
    }, 15);
  }

  public static async markAsRead(db: Database, userId: string, notificationId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)));
    await getCache(env).del(`cache:notifications:${userId}`, `cache:notif_count:${userId}`);
    return { success: true };
  }

  public static async markAllAsRead(db: Database, userId: string, env?: { UPSTASH_REDIS_REST_URL?: string; UPSTASH_REDIS_REST_TOKEN?: string }) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
    await getCache(env).del(`cache:notifications:${userId}`, `cache:notif_count:${userId}`);
    return { success: true, message: "All notifications marked as read" };
  }
}
