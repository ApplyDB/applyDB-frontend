export const API_URL = import.meta.env.VITE_API_URL as string | undefined;

// With no API URL, the app keeps using the mock services
export const USE_API = Boolean(API_URL);

export const googleSignInUrl = `${API_URL}/oauth2/authorization/google`;