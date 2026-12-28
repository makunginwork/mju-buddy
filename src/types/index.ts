export type UserRole = "student" | "staff" | "visitor";
export type AppLanguage = "th" | "en" | "zh";
export type Language = AppLanguage;
export type DomainZone = "campus" | "external";
export type ScopeZone = "all" | DomainZone;
export type WorkspaceId = "thailand_public" | "chiangmai_city" | "mju_campus";

export type KnowledgeCategory =
  | "academic"
  | "activity"
  | "scholarship"
  | "transport"
  | "campus"
  | "staff"
  | "visitor"
  | "health"
  | "shop"
  | "tourism";

export type KnowledgeStatus = "verified" | "pending" | "expired";
export type KnowledgeSourceType = "official" | "community";

export interface KnowledgeEntry {
  id: string;
  workspaceId?: WorkspaceId;
  zone?: DomainZone;
  category: KnowledgeCategory;
  roles: UserRole[];
  title: string;
  content: string;
  source: string;
  sourceUrl: string;
  keywords: string[];
  status?: KnowledgeStatus;
  sourceType?: KnowledgeSourceType;
  expiresAt?: string | null;
  createdAt?: string;
}

export type BuildingCategory =
  | "office"
  | "academic"
  | "library"
  | "food"
  | "health"
  | "sports"
  | "event"
  | "shop"
  | "tourism";

export interface BuildingLocation {
  id: string;
  workspaceId?: WorkspaceId;
  zone?: DomainZone;
  name: string;
  nameEn?: string;
  nameZh?: string;
  aliases: string[];
  category: BuildingCategory;
  lat: number;
  lng: number;
  openHours: string;
  openHoursEn?: string;
  openHoursZh?: string;
  phone: string;
  description?: string;
  descriptionEn?: string;
  descriptionZh?: string;
  temporaryNotice?: string;
}

export type TramLineId = "red" | "blue";

export interface TramStop {
  stopNumber?: number;
  stopName: string;
  stopNameEn?: string;
  stopNameZh?: string;
  lat: number;
  lng: number;
  interchangeWith?: TramLineId[];
}

export interface TramPathPoint {
  lat: number;
  lng: number;
  stopName?: string;
  stopNameEn?: string;
  stopNameZh?: string;
}

export interface TramScheduleBand {
  startTime: string;
  endTime: string;
  headwayMinutes?: number;
  departures?: string[];
}

export interface TramLineDefinition {
  id: TramLineId;
  name: string;
  nameEn: string;
  nameZh: string;
  color: string;
  serviceHours: string;
  headwayMinutes: number;
  loopMinutes: number;
  scheduleBands?: TramScheduleBand[];
  stops: TramStop[];
  path?: TramPathPoint[];
}

export interface LocationsData {
  buildings: BuildingLocation[];
  tramRoute: TramStop[];
  tramPath?: TramPathPoint[];
  tramLines?: TramLineDefinition[];
}

export interface ChatHistoryItem {
  sender: "user" | "ai";
  text: string;
}

export interface BuildingStatusInfo {
  status: "open" | "closing_soon" | "closed" | "unknown";
  minutesUntilClose: number | null;
  statusLabel: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  sources?: string[];
  suggestedLocationId?: string | null;
  cached?: boolean;
  createdAt: number;
}

export interface ChatApiRequest {
  message: string;
  role: UserRole;
  lang?: AppLanguage;
  scope?: ScopeZone;
  workspaceId?: WorkspaceId;
  history?: ChatHistoryItem[];
}

export interface ChatApiResponse {
  reply: string;
  sources: string[];
  suggestedLocationId: string | null;
  cached?: boolean;
}

export interface SnapSummary {
  whatToDo: string;
  whereToSubmit: string;
  deadline: string;
}

export interface SnapApiRequest {
  imageBase64: string;
  mimeType: string;
  role: UserRole;
  lang?: AppLanguage;
  workspaceId?: WorkspaceId;
}

export interface SnapApiResponse {
  summary: SnapSummary;
  rawExplanation: string;
  googleMapsQuery: string;
  deadlineIso?: string | null;
  checklist?: string[];
  matchedLocationId?: string | null;
}

export interface QueryLogItem {
  id: string;
  query: string;
  role: UserRole;
  answered: boolean;
  cached: boolean;
  createdAt: string;
}

export interface PendingSubmission {
  id: string;
  title: string;
  category: KnowledgeCategory;
  content: string;
  submitterName: string;
  submitterRole: "student" | "staff";
  expiresAt?: string | null;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface StudentTask {
  id: string;
  title: string;
  whereToSubmit?: string;
  deadlineText?: string;
  deadlineIso?: string | null;
  checklist: string[];
  completed: boolean;
  createdAt: string;
}

export interface ActivityRecord {
  id: string;
  title: string;
  category: string;
  hours: number;
  date: string;
  createdAt: string;
}

export interface StaffIngestRequest {
  imageBase64?: string;
  mimeType?: string;
  rawText?: string;
}

export interface StaffIngestDraft {
  zone?: DomainZone;
  title: string;
  category: KnowledgeCategory;
  roles: UserRole[];
  content: string;
  source: string;
  sourceUrl: string;
  keywords: string[];
  expiresAt: string | null;
}
