import { eq } from "drizzle-orm";
import {
  Database,
  users,
  userProfiles,
  workerProfiles,
  companyProfiles,
  companyLocations,
  companyVerifications,
  policeWorkerVerifications,
  workerFaceVerifications,
} from "../../db";
import { SubmitOnboardingInput } from "./onboarding.schema";
import { invalidateUserAuthCache } from "../../middlewares/auth.middleware";

export class OnboardingService {
  /**
   * Check onboarding status for an authenticated user
   */
  public static async getStatus(db: Database, userId: string) {
    const [user] = await db
      .select({
        id: users.id,
        role: users.role,
        onboardingCompleted: users.onboardingCompleted,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    return {
      onboardingCompleted: user.onboardingCompleted,
      role: user.role,
    };
  }

  /**
   * Get full onboarding profile for an authenticated user
   */
  public static async getProfile(db: Database, userId: string) {
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        phoneNumber: users.phoneNumber,
        role: users.role,
        onboardingCompleted: users.onboardingCompleted,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    if (!user.onboardingCompleted || !user.role) {
      return {
        onboardingCompleted: false,
        role: null,
        user,
        profile: null,
      };
    }

    let roleProfile: unknown = null;

    if (user.role === "user") {
      const [uProfile] = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, userId))
        .limit(1);
      roleProfile = uProfile || null;
    } else if (user.role === "worker") {
      const [wProfile] = await db
        .select()
        .from(workerProfiles)
        .where(eq(workerProfiles.userId, userId))
        .limit(1);
      roleProfile = wProfile || null;
    } else if (user.role === "company") {
      const [cProfile] = await db
        .select()
        .from(companyProfiles)
        .where(eq(companyProfiles.userId, userId))
        .limit(1);

      if (cProfile) {
        const locations = await db
          .select()
          .from(companyLocations)
          .where(eq(companyLocations.companyProfileId, cProfile.id));

        roleProfile = {
          ...cProfile,
          locations,
        };
      }
    }

    return {
      onboardingCompleted: true,
      role: user.role,
      user,
      profile: roleProfile,
    };
  }

  /**
   * Submit initial role onboarding profile
   */
  public static async submitOnboarding(
    db: Database,
    userId: string,
    payload: SubmitOnboardingInput
  ) {
    // 1. Check if user exists and onboarding status
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    if (user.onboardingCompleted) {
      throw new Error("User has already completed onboarding. Duplicate onboarding is not allowed.");
    }

    let createdProfile: unknown = null;

    // 2. Create role-specific profile based on selected role
    if (payload.role === "user") {
      const [newProfile] = await db
        .insert(userProfiles)
        .values({
          userId,
          address: payload.address,
          profilePictureUrl: payload.profilePictureUrl || payload.profilePicture || null,
        })
        .returning();

      createdProfile = newProfile;
    } else if (payload.role === "worker") {
      const facePhoto = payload.facePhotoUrl || payload.profilePictureUrl || payload.profilePicture || null;
      const [newProfile] = await db
        .insert(workerProfiles)
        .values({
          userId,
          profession: payload.profession.toLowerCase().trim(),
          dateOfBirth: payload.dateOfBirth,
          gender: payload.gender,
          profile: payload.profile.trim(),
          experience: payload.experience,
          serviceRadius: payload.serviceRadius,
          address: payload.address,
          profilePictureUrl: facePhoto,
          faceEmbedding: payload.faceEmbedding || null,
          facePhotoUrl: facePhoto,
          faceRegisteredAt: payload.faceEmbedding ? new Date() : null,
        })
        .returning();

      if (payload.faceEmbedding && payload.faceEmbedding.length > 0) {
        await db.insert(workerFaceVerifications).values({
          workerId: userId,
          verificationType: "signup",
          similarityScore: 100,
          isVerified: true,
          registeredPhotoUrl: facePhoto,
          arrivalPhotoUrl: facePhoto,
          notes: "Biometric 128-D facial vector embedding registered during worker onboarding signup.",
        });
      }

      createdProfile = newProfile;
    } else if (payload.role === "company") {
      const [newProfile] = await db
        .insert(companyProfiles)
        .values({
          userId,
          organizationName: payload.organizationName.trim(),
          companyLogoUrl: payload.companyLogoUrl || payload.companyLogo || null,
          organizationType: payload.organizationType.trim(),
          companyDescription: payload.companyDescription?.trim() || null,
          website: payload.website?.trim() || null,
          businessEmail: payload.businessEmail.toLowerCase().trim(),
          businessPhone: payload.businessPhone.trim(),
          representative: payload.representative,
        })
        .returning();

      // Insert all company locations
      const insertedLocations = await db
        .insert(companyLocations)
        .values(
          payload.locations.map((loc) => ({
            companyProfileId: newProfile.id,
            label: loc.label.trim(),
            address: loc.address,
          }))
        )
        .returning();

      createdProfile = {
        ...newProfile,
        locations: insertedLocations,
      };

      // Automatically generate a Company Police Verification Request in 'pending' status
      const randomSuffix = Math.floor(2000 + Math.random() * 8000);
      const refNumber = `CR-${randomSuffix}`;
      const primaryLoc = payload.locations[0]?.address;
      const addrStr = primaryLoc
        ? `${primaryLoc.line1}, ${primaryLoc.city}, ${primaryLoc.state}`
        : "Commercial Registered Office";
      const cityStr = primaryLoc?.city || "Chandigarh";
      const stateStr = primaryLoc?.state || "Chandigarh (UT)";
      const todayStr = new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

      await db.insert(companyVerifications).values({
        referenceNumber: refNumber,
        companyUserId: userId,
        companyName: payload.organizationName.trim(),
        cin: `COOP-${cityStr.substring(0, 3).toUpperCase()}-2026-${Math.floor(10000 + Math.random() * 90000)}`,
        companyType: payload.organizationType.trim(),
        registrationDate: todayStr,
        address: addrStr,
        city: cityStr,
        state: stateStr,
        contactEmail: payload.businessEmail.toLowerCase().trim(),
        contactPhone: payload.businessPhone.trim(),
        authorizedPerson: payload.representative,
        requestDate: todayStr,
        status: "pending",
        policeStation: "Sector 17 Police Station (Economic Offences Wing)",
        stationDistrict: "Central District Chandigarh",
        remarks: "Company registration submitted upon onboarding. Awaiting statutory registrar records verification and physical premises check.",
        documents: [
          {
            id: "cdoc_1",
            title: "State Cooperative Registration Certificate",
            type: "Statutory Registration",
            status: "Attached",
            filename: `coop_reg_${userId.slice(0, 8)}.pdf`,
            date: todayStr,
          },
          {
            id: "cdoc_2",
            title: "Commercial Head Office Lease Deed",
            type: "Address Proof",
            status: "Attached",
            filename: `lease_${userId.slice(0, 8)}.pdf`,
            date: todayStr,
          },
        ],
      });
    }

    // 3. Atomically update users table: activate role and mark onboarding completed
    const [updatedUser] = await db
      .update(users)
      .set({
        role: payload.role,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    // Invalidate user cache so immediate subsequent dashboard calls reflect the new role
    invalidateUserAuthCache(userId);

    return {
      onboardingCompleted: true,
      role: updatedUser.role,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        username: updatedUser.username,
        email: updatedUser.email,
        phoneNumber: updatedUser.phoneNumber,
        role: updatedUser.role,
        onboardingCompleted: updatedUser.onboardingCompleted,
        profilePictureUrl: (createdProfile as any)?.profilePictureUrl || (createdProfile as any)?.facePhotoUrl || (createdProfile as any)?.companyLogoUrl || null,
        avatarUrl: (createdProfile as any)?.profilePictureUrl || (createdProfile as any)?.facePhotoUrl || (createdProfile as any)?.companyLogoUrl || null,
      },
      profile: createdProfile,
    };
  }

  /**
   * Quick Join as any role when onboarding enforcement is bypassed / turned OFF
   */
  public static async quickJoinRole(
    db: Database,
    userId: string,
    role: "user" | "worker" | "company",
    customData?: { profession?: string; organizationName?: string }
  ) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    let createdProfile: any = null;
    const defaultAddress = {
      line1: "SCO 142-143, Sector 22-B",
      city: "Chandigarh",
      state: "Punjab",
      postalCode: "160022",
      country: "India",
    };

    if (role === "user") {
      const [existing] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId)).limit(1);
      if (!existing) {
        const [uProfile] = await db
          .insert(userProfiles)
          .values({
            userId,
            address: defaultAddress,
          })
          .returning();
        createdProfile = uProfile;
      } else {
        createdProfile = existing;
      }
    } else if (role === "worker") {
      const profession = customData?.profession || "electrician";
      const [existing] = await db.select().from(workerProfiles).where(eq(workerProfiles.userId, userId)).limit(1);
      if (!existing) {
        const [wProfile] = await db
          .insert(workerProfiles)
          .values({
            userId,
            profession,
            dateOfBirth: "1994-05-14",
            gender: "Male",
            profile: `Skilled ${profession} professional verified on Karmika platform.`,
            experience: 5,
            serviceRadius: 20,
            address: defaultAddress,
          })
          .returning();
        createdProfile = wProfile;

        // Auto-seed an approved worker verification for instant test flow
        const refNum = `WR-${Math.floor(1000 + Math.random() * 9000)}`;
        await db.insert(policeWorkerVerifications).values({
          referenceNumber: refNum,
          batchOrderId: `ORD-QUICK-${Math.floor(100 + Math.random() * 900)}`,
          workerUserId: userId,
          workerName: user.name,
          phone: user.phoneNumber,
          dob: "1994-05-14",
          address: `${defaultAddress.line1}, ${defaultAddress.city}`,
          city: defaultAddress.city,
          state: defaultAddress.state,
          idType: "Aadhaar Card",
          maskedIdNumber: `XXXX-XXXX-${Math.floor(1000 + Math.random() * 9000)}`,
          companyName: "Karmika Collective",
          companyLocation: "Chandigarh Central",
          jobRole: profession,
          jobType: "Commercial Workforce Contract",
          requestDate: new Date().toLocaleDateString("en-GB"),
          status: "approved",
          remarks: "Fast-track verification cleared via Bypass / Direct Mode",
          verifiedAt: new Date().toISOString(),
        }).onConflictDoNothing();
      } else {
        createdProfile = existing;
      }
    } else if (role === "company") {
      const orgName = customData?.organizationName || `${user.name} Cooperative Society Ltd.`;
      const [existing] = await db.select().from(companyProfiles).where(eq(companyProfiles.userId, userId)).limit(1);
      if (!existing) {
        const [cProfile] = await db
          .insert(companyProfiles)
          .values({
            userId,
            organizationName: orgName,
            organizationType: "Worker Cooperative / Labour Society",
            companyDescription: "Authorized cooperative providing skilled certified community services.",
            businessEmail: user.email,
            businessPhone: user.phoneNumber,
            representative: {
              name: user.name,
              designation: "Managing Director & Secretary",
              email: user.email,
              phone: user.phoneNumber,
            },
          })
          .returning();

        await db.insert(companyLocations).values({
          companyProfileId: cProfile.id,
          label: "Head Office",
          address: defaultAddress,
        });

        const refNum = `CR-${Math.floor(2000 + Math.random() * 8000)}`;
        await db.insert(companyVerifications).values({
          referenceNumber: refNum,
          companyUserId: userId,
          companyName: orgName,
          cin: `COOP-CHD-2026-${Math.floor(10000 + Math.random() * 90000)}`,
          companyType: "Worker Cooperative / Labour Society",
          registrationDate: new Date().toLocaleDateString("en-GB"),
          address: `${defaultAddress.line1}, ${defaultAddress.city}`,
          city: defaultAddress.city,
          state: defaultAddress.state,
          contactEmail: user.email,
          contactPhone: user.phoneNumber,
          authorizedPerson: {
            name: user.name,
            designation: "Managing Director",
            email: user.email,
            phone: user.phoneNumber,
          },
          requestDate: new Date().toLocaleDateString("en-GB"),
          status: "approved",
          policeStation: "Sector 17 Police Station (Economic Offences Wing)",
          stationDistrict: "Central District Chandigarh",
          remarks: "Direct clearance via Admin Bypass Mode",
          verifiedAt: new Date().toISOString(),
        }).onConflictDoNothing();

        createdProfile = cProfile;
      } else {
        createdProfile = existing;
      }
    }

    // Atomically activate role & onboardingCompleted
    const [updatedUser] = await db
      .update(users)
      .set({
        role,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    invalidateUserAuthCache(userId);

    return {
      onboardingCompleted: true,
      role: updatedUser.role,
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        username: updatedUser.username,
        email: updatedUser.email,
        phoneNumber: updatedUser.phoneNumber,
        role: updatedUser.role,
        onboardingCompleted: updatedUser.onboardingCompleted,
      },
      profile: createdProfile,
    };
  }
}
