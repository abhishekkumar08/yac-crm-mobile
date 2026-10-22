export type User = { id: string; name: string; email: string; profile: string; roleName?: string };

export type Field = {
  name: string;
  label: string;
  type: string;
  key?: string;
  required?: boolean;
  readonly?: boolean;
  system?: boolean;
  picklist?: string[] | null;
  referenceTo?: string | null;
  returnType?: string | null;
  defaultValue?: unknown;
};

export type CrmRecord = {
  id: string;
  object: string;
  name: string | null;
  $names?: Record<string, string | null>;
  [field: string]: unknown;
};

export type ObjectSummary = { name: string; label: string; plural: string; prefix: string; icon?: string };

export type ListView = { id: string; name: string; columns: string[] };

export type ObjectMeta = ObjectSummary & {
  nameField: string;
  fields: Field[];
  layout: {
    sections: { label: string; fields: string[] }[];
    related: { object: string; label?: string; columns: string[] }[];
    highlights: string[];
  };
  views: ListView[];
};

export type RelatedList = { object: string; label?: string; columns: string[]; records: CrmRecord[]; total: number };

export type FeedComment = { id: string; body: string; authorName: string | null; createdAt: string };

export type FeedItem = {
  id: string;
  type: string;
  body: string | null;
  changes: { field: string; label?: string; from: unknown; to: unknown }[] | null;
  authorName: string | null;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  comments: FeedComment[];
};

export type Notification = { id: string; type: string; title: string; body: string | null; link: string | null; createdAt: string; read: boolean };

export type Approval = {
  id: string;
  object: string;
  recordId: string;
  recordName: string;
  submittedByName: string | null;
  submittedAt: string;
};

export type Home = {
  tasks: CrmRecord[];
  events: CrmRecord[];
  keyDeals: CrmRecord[];
  recent: { id: string; object: string; name: string }[];
  assistant: { kind: string; count: number; records: CrmRecord[] }[];
  quarter: { from: string; to: string; closedWon: number; open: number };
};

export type LookupOption = { id: string; name: string; object: string; label?: string };

export type Mention = { id: string; name: string };

export type Segment = { text: string; userId?: string };

export type FormValues = Record<string, unknown>;

export type Session = {
  user: User | null | undefined;
  currency: string;
  objects: ObjectSummary[];
  unread: number;
  refreshUnread: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export type Loaded<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
  refreshing: boolean;
  reload: () => Promise<void>;
  refresh: () => Promise<void>;
};
