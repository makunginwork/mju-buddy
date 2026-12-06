export type UserRole = "student" | "staff" | "visitor";

export type KnowledgeCategory =
  | "academic"
  | "activity"
  | "scholarship"
  | "transport"
  | "campus"
  | "staff"
  | "visitor"
  | "health";

export interface KnowledgeEntry {
  id: string;
  category: KnowledgeCategory;
  roles: UserRole[];
  title: string;
  content: string;
  source: string;
  sourceUrl: string;
  keywords: string[];
}

export type BuildingCategory =
  | "office"
  | "academic"
  | "library"
  | "food"
  | "health"
  | "sports"
  | "event";

export interface BuildingLocation {
  id: string;
  name: string;
  aliases: string[];
  category: BuildingCategory;
  lat: number;
  lng: number;
  openHours: string;
  phone: string;
  description?: string;
}

export interface TramStop {
  stopName: string;
  lat: number;
  lng: number;
}

export interface TramPathPoint {
  lat: number;
  lng: number;
  stopName?: string;
}

export interface LocationsData {
  buildings: BuildingLocation[];
  tramRoute: TramStop[];
  tramPath?: TramPathPoint[];
}

export interface ChatHistoryItem {
  sender: "user" | "ai";
  text: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  sources?: string[];
  suggestedLocationId?: string | null;
  createdAt: number;
}

export interface ChatApiRequest {
  message: string;
  role: UserRole;
  history?: ChatHistoryItem[];
}

export interface ChatApiResponse {
  reply: string;
  sources: string[];
  suggestedLocationId: string | null;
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
}

export interface SnapApiResponse {
  summary: SnapSummary;
  rawExplanation: string;
  googleMapsQuery: string;
}
