export type Bindings = {
  GROQ_API_KEY: string;
  GEMINI_API_KEY: string;
  CONVEX_URL: string;
  CONVEX_DEPLOYMENT: string;
  CONVEX_DEPLOY_KEY?: string;
  DATABASE_URL: string;
  CNOTES_DB_URL: string;
  AUTH_SECRET: string;
  INTERNAL_KEY: string;
  CLOUDINARY_CLOUD_NAME: string;
  CLOUDINARY_API_KEY: string;
  CLOUDINARY_API_SECRET: string;
  SENTRY_DSN: string;
  ENVIRONMENT?: string;
  TAVILY_API_KEY: string;
  GEMINI_OCR_API_KEY: string;
  GROQ_OCR_API_KEY: string;
};

export type functionReturnType = {
  successState: boolean,
  errorState: boolean,
  message?: string,
  data?: any,
  error?: string,
};

export type userObject = {
  name: string;
  email: string;
  picture: string;
}

export type AppVariables = {
  user: userObject | undefined
}