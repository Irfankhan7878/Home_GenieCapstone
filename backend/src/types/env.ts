export interface Bindings {
  DATABASE_URL: string;
  JWT_SECRET: string;
  ENVIRONMENT?: string;
  RESEND_API_KEY?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

export interface UserSession {
  id: string;
  email: string;
  username: string;
  role: string | null;
  onboardingCompleted: boolean;
  accountStatus?: string;
}

export interface Variables {
  user?: UserSession;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: Variables;
}
