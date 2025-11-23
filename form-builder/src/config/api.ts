// API Configuration for both development and production

// Get the base API URL based on environment
export const getApiBaseUrl = (): string => {
  // In production (Vercel), use relative path
  if (import.meta.env.PROD) {
    return '/api';
  }

  // In development, use localhost
  return 'http://localhost:8000/api';
};

export const API_BASE_URL = getApiBaseUrl();
