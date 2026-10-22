import { Platform } from "react-native";
import type { Approval, CrmRecord, FeedItem, Home, ListView, LookupOption, Notification, ObjectMeta, ObjectSummary, RelatedList, User } from "./types.ts";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === "web" ? "/api" : "http://127.0.0.1:4400/api");

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;
  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (fn: () => void) => { onSignedOut = fn; };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? { accept: "application/json" } : { accept: "application/json", "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, `Can't reach the CRM at ${API_URL}. Is the server running?`);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== "/auth/login") onSignedOut();
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status}).`, data.fields);
  }
  return data as T;
}

const qs = (params: Record<string, string | number | undefined>) => {
  const s = Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join("&");
  return s ? `?${s}` : "";
};

export const api = {
  login: (email: string, password: string) => request<User>("POST", "/auth/login", { email, password }),
  logout: () => request<{ ok: true }>("POST", "/auth/logout", {}),
  me: () => request<User>("GET", "/me"),
  users: () => request<User[]>("GET", "/users"),
  corporateCurrency: () => request<{ corporate: string }>("GET", "/meta/currencies"),
  home: () => request<Home>("GET", "/home"),
  objects: () => request<ObjectSummary[]>("GET", "/meta/objects"),
  object: (name: string) => request<ObjectMeta>("GET", `/meta/objects/${name}`),
  list: (object: string, p: { q?: string; sort?: string; view?: string; limit?: number; offset?: number }) =>
    request<{ records: CrmRecord[]; total: number; columns?: ListView["columns"] }>("GET", `/records/${object}${qs(p)}`),
  record: (object: string, id: string) => request<CrmRecord>("GET", `/records/${object}/${id}`),
  create: (object: string, values: Record<string, unknown>) => request<CrmRecord>("POST", `/records/${object}`, values),
  update: (object: string, id: string, values: Record<string, unknown>) => request<CrmRecord>("PATCH", `/records/${object}/${id}`, values),
  related: (object: string, id: string) => request<RelatedList[]>("GET", `/records/${object}/${id}/related`),
  timeline: (object: string, id: string) => request<CrmRecord[]>("GET", `/records/${object}/${id}/timeline`),
  feed: (object: string, id: string) => request<{ items: FeedItem[]; following: boolean }>("GET", `/records/${object}/${id}/feed`),
  post: (object: string, id: string, body: string) => request<FeedItem>("POST", `/records/${object}/${id}/feed`, { body }),
  comment: (itemId: string, body: string) => request<unknown>("POST", `/feed/${itemId}/comments`, { body }),
  like: (itemId: string) => request<unknown>("POST", `/feed/${itemId}/like`, {}),
  lookup: (objects: string, q: string) => request<LookupOption[]>("GET", `/lookup${qs({ objects, q })}`),
  notifications: () => request<{ items: Notification[]; unread: number }>("GET", "/notifications"),
  markRead: (ids?: string[]) => request<{ ok: true }>("POST", "/notifications/read", { ids }),
  pendingApprovals: () => request<Approval[]>("GET", "/approvals/pending"),
  decide: (id: string, decision: "approve" | "reject", comment: string) =>
    request<unknown>("POST", `/approvals/${id}/decide`, { decision, comment }),
  approvalState: (object: string, id: string) =>
    request<{ hasProcess: boolean; history: { status: string }[] }>("GET", `/records/${object}/${id}/approvals`),
  submitForApproval: (object: string, id: string, comment: string) =>
    request<unknown>("POST", `/records/${object}/${id}/approvals`, { comment }),
};
