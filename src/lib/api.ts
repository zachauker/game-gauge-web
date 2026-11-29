import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// Create axios instance
export const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

function clearAuthAndRedirect() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    window.location.href = '/login';
  }
}

type RetryableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// A 401 means the access token (short-lived, ~15min) has expired. Rather than
// immediately bouncing the user to the login page, silently exchange the
// refresh token (long-lived) for a new access token and retry the request —
// this is what keeps a signed-in user signed in across app restarts without
// re-prompting for credentials (or, for Steam users, the Steam login page).
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });
      const { accessToken, refreshToken: newRefreshToken } = response.data.data;

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', newRefreshToken);

      return accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiError>) => {
    const config = error.config as RetryableConfig | undefined;

    const isRefreshCall = config?.url?.includes('/auth/refresh');
    if (error.response?.status === 401 && config && !config._retried && !isRefreshCall) {
      config._retried = true;
      try {
        const newAccessToken = await refreshAccessToken();
        config.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(config);
      } catch {
        clearAuthAndRedirect();
        return Promise.reject(error);
      }
    }

    if (error.response?.status === 401) {
      clearAuthAndRedirect();
    }

    return Promise.reject(error);
  }
);

export type ListType = "wishlist" | "playing" | "completed" | "custom";

// Type definitions matching backend API responses
export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    message: string;
    code: string;
    details?: Array<{
      field: string;
      message: string;
    }>;
  };
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// User types
export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  bio?: string;
  avatar?: string;
  role?: string;
  steamId?: string;
  steamUsername?: string;
  steamAvatar?: string;
  steamProfileUrl?: string;
  twoFactorEnabled?: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

/** Returned by POST /auth/login instead of AuthResponse when 2FA is enabled. */
export interface TwoFactorChallengeResponse {
  twoFactorRequired: true;
  challengeToken: string;
}

export type LoginResponse = (AuthResponse & { twoFactorRequired: false }) | TwoFactorChallengeResponse;

// Game types
export interface Game {
  id: string;
  igdbId?: number;
  title: string;
  slug: string;
  description?: string;
  releaseDate?: string;
  developer?: string;
  publisher?: string;
  genres: string[];
  platforms: string[];
  coverImage?: string;
  metacritic?: number;
  createdAt: string;
  updatedAt: string;
  _count?: {
    reviews: number;
    ratings: number;
  };
}

// IGDB types
export interface IGDBGame {
  id: number;
  name: string;
  cover?: {
    url: string;
    image_id: string;
  };
  first_release_date?: number;
  rating?: number;
  platforms?: Array<{
    name: string;
    abbreviation?: string;
  }>;
  genres?: Array<{
    name: string;
  }>;
  game_modes?: Array<{
    name: string;
  }>;
  summary?: string;
  storyline?: string;
  inDatabase?: boolean;
}

// Rating types
export interface Rating {
  id: string;
  score: number;
  userId: string;
  gameId: string;
  createdAt: string;
  updatedAt: string;
}

export interface RatingStats {
  averageScore: number;
  totalRatings: number;
  distribution: Array<{
    score: number;
    count: number;
  }>;
}

// Review types
export interface Review {
  id: string;
  content: string;
  userId: string;
  gameId: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    username: string;
    avatar?: string;
  };
}

export type ListSortBy = "custom" | "title" | "dateAdded" | "progress" | "releaseDate" | "rating";
export type ListSortDir = "asc" | "desc";

// List types
export interface GameList {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  isDefault: boolean;
  listType: ListType;
  sortBy: ListSortBy;
  sortDir: ListSortDir;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    username: string;
    avatar?: string;
  };
  items?: GameListItem[];
  _count?: {
    items: number;
  };
}

export interface GameListItem {
  id: string;
  listId: string;
  gameId: string;
  notes?: string;
  order: number;
  progressPct?: number | null;
  progressNote?: string | null;
  completedAt?: string | null;
  completionType?: string | null;
  steamAchievements?: SteamAchievements | null;
  createdAt: string;
  game?: {
    id: string;
    title: string;
    slug: string;
    coverImage?: string;
    releaseDate?: string;
    genres?: string[];
    platforms?: string[];
    ratings?: { score: number }[];
  };
}

export interface SteamAchievements {
  earned: number;
  total: number;
  percentage: number;
  lastFetched: string;
}

export interface DefaultLists {
  wishlist: { id: string; listType: string; name: string } | null;
  currentlyPlaying: { id: string; listType: string; name: string } | null;
  completed: { id: string; listType: string; name: string } | null;
}

// Helper function to extract error message
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<ApiError>;
    if (axiosError.response?.data?.error) {
      return axiosError.response.data.error.message;
    }
    return axiosError.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
}

export default api;
