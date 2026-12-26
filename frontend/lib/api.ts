// Public API client for frontend sections
import type { Branch } from "./branches";

export interface Course {
  id: string;
  slug: string;
  title: string;
  description: string;
  longDesc?: string;
  duration: string;
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
  price: number;
  isActive: boolean;
  isFeatured: boolean;
  order: number;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  name: string;
  email: string;
  phone?: string;
  age: number;
  city: string;
  message?: string;
  program: string;
  courseId?: string;
}

export interface Stats {
  students: number;
  employed: number;
  courses: number;
  years: number;
}

export interface Review {
  /** Number in the legacy hardcoded fallback, cuid once stored in the DB. */
  id: number | string;
  name: string;
  role: string;
  initials: string;
  color: string;
  stars: number;
  text: string;
  course: string;
}

export interface SiteContent {
  id: string;
  aboutTitle: string;
  aboutBody: string;
  statStudents: number;
  statEmployed: number;
  statYears: number;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  updatedAt: string;
}

export interface Teacher {
  /** Number in the legacy hardcoded fallback, cuid once stored in the DB. */
  id: number | string;
  name: string;
  role: string;
  bio: string;
  tags: string[];
  initials: string;
  /**
   * Public Supabase Storage URL. Optional rather than required because the
   * fallback roster has no photos, and null whenever a mentor has not been
   * given one — both cases fall back to the initials badge.
   */
  photoUrl?: string | null;
  color: string;
}

const API_BASE_URL = '/api'; // Use Next.js API routes

/**
 * A failed /api call. Carries the HTTP status so the UI can pick a message a
 * visitor understands; `message` keeps the raw response for the console only
 * and must never be shown on the page.
 */
export class ApiError extends Error {
  constructor(readonly status: number, body: string) {
    super(`API Error: ${status} - ${body}`);
    this.name = 'ApiError';
  }
}

class API {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new ApiError(response.status, error);
    }

    return response.json() as Promise<T>;
  }

  async getCourses(): Promise<Course[]> {
    return this.request<Course[]>('/courses');
  }

  async submitApplication(application: Application): Promise<{ success: boolean; message: string }> {
    return this.request('/applications', {
      method: 'POST',
      body: JSON.stringify(application),
    });
  }

  async getStats(): Promise<Stats> {
    return this.request<Stats>('/public/stats');
  }

  async getReviews(): Promise<Review[]> {
    return this.request<Review[]>('/public/reviews');
  }

  async getTeachers(): Promise<Teacher[]> {
    return this.request<Teacher[]>('/public/teachers');
  }

  async getBranches(): Promise<Branch[]> {
    return this.request<Branch[]>('/public/branches');
  }

  async getSiteContent(): Promise<SiteContent> {
    return this.request<SiteContent>('/public/site-content');
  }
}

export const api = new API();