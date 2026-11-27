export type ArticleStatus =
  | 'DRAFT'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'PUBLISHED'
  | 'ARCHIVED';
export type ArticleFormat = 'NEWS' | 'ANALYSIS' | 'EXPLAINER' | 'RESEARCH' | 'OPINION';
export type UserRole = 'ADMIN' | 'EDITOR' | 'AUTHOR' | 'CONTRIBUTOR' | 'READER';

export interface AppFeatures {
  multiRoleWorkflow: boolean;
  readerEngagementEnabled: boolean;
  workflowMode: 'multi-role-4' | 'solo-admin-reader-2';
}

export interface ArticleComment {
  id: string;
  content: string;
  createdAt: string;
  userId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorRole: UserRole;
}

export interface ArticleEngagement {
  likeCount: number;
  hasLiked: boolean;
  comments: ArticleComment[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  color?: string | null;
  sortOrder: number;
  _count?: { articles: number };
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  _count?: { articles: number };
}

export interface Author {
  id: string;
  name: string;
  slug: string;
  bio?: string | null;
  shortBio?: string | null;
  avatarUrl?: string | null;
  designation?: string | null;
  twitter?: string | null;
  linkedin?: string | null;
  website?: string | null;
  isActive?: boolean;
  user?: {
    id: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  };
  _count?: { articles: number };
}

export interface ArticleReference {
  id?: string;
  title: string;
  url?: string | null;
  source?: string | null;
  accessedAt?: string | null;
  sortOrder?: number;
}

export interface EditorialReview {
  id: string;
  articleId: string;
  reviewerId: string;
  status: string;
  comments?: string | null;
  createdAt: string;
  reviewer?: {
    id: string;
    email: string;
    role: UserRole;
    author?: { name: string } | null;
  };
}

export interface Article {
  id: string;
  title: string;
  subtitle?: string | null;
  slug: string;
  content: string;
  excerpt?: string | null;
  featuredImage?: string | null;
  imageCaption?: string | null;
  authorId?: string;
  categoryId?: string;
  format: ArticleFormat;
  status: ArticleStatus;
  abstract?: string | null;
  researchQuestion?: string | null;
  methodology?: string | null;
  policyImplications?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  canonicalUrl?: string | null;
  readingTime?: number | null;
  wordCount?: number | null;
  viewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  lastEditedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  author: Author;
  category: Category;
  tags: { tag: Tag }[];
  references: ArticleReference[];
  reviews?: EditorialReview[];
  researchTopicId?: string | null;
}

export interface ResearchNote {
  id: string;
  researchId: string;
  title: string;
  content: string;
  sourceUrl?: string | null;
  sourceName?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchTopic {
  id: string;
  title: string;
  summary?: string | null;
  status: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  notes: ResearchNote[];
  articles?: Array<{ id: string; title: string; slug: string; status: ArticleStatus }>;
  _count?: { notes: number; articles: number };
}

export interface ArticleSummary {
  id: string;
  title: string;
  subtitle?: string | null;
  slug: string;
  excerpt?: string | null;
  featuredImage?: string | null;
  imageCaption?: string | null;
  format: ArticleFormat;
  status: ArticleStatus;
  readingTime?: number | null;
  wordCount?: number | null;
  viewCount: number;
  isFeatured: boolean;
  isTrending: boolean;
  publishedAt?: string | null;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  author: Author;
  category: Category;
  tags: { tag: Tag }[];
  _count?: { likes: number; comments: number };
}

export interface User {
  id: string;
  email: string;
  displayName?: string | null;
  role: UserRole;
  isActive: boolean;
  author?: Author | null;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  isActive: boolean;
  subscribedAt: string;
  unsubscribedAt?: string | null;
}

export interface SubscriberListResponse {
  items: NewsletterSubscriber[];
  total: number;
  activeCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardStats {
  totalArticles: number;
  publishedArticles: number;
  draftArticles: number;
  reviewArticles: number;
  totalAuthors: number;
  totalSubscribers: number;
}

export interface ArticleFormData {
  title: string;
  subtitle: string;
  slug: string;
  content: string;
  excerpt: string;
  featuredImage: string;
  imageCaption: string;
  categoryId: string;
  authorId: string;
  format: ArticleFormat;
  status: ArticleStatus;
  abstract: string;
  researchQuestion: string;
  methodology: string;
  policyImplications: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  tagIds: string[];
  references: ArticleReference[];
  isFeatured: boolean;
  isTrending: boolean;
  publishedAt: string;
  scheduledAt: string;
}
