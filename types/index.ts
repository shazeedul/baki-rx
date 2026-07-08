export type SyncStatus = "created" | "updated" | "synced";

export interface BaseEntity {
  id: string; // uuid
  business_id: string; // uuid
  created_at: string; // ISO 8601
  updated_at: string | null; // ISO 8601
  deleted_at: string | null; // ISO 8601
  sync_status: SyncStatus;
}

export interface Customer extends BaseEntity {
  name: string;
  phone: string | null;
  address: string | null;
  created_by: string; // profile id of staff
}

export interface Sale extends BaseEntity {
  customer_id: string | null;
  amount: number;
  description: string | null;
  sale_date: string; // ISO 8601
}

export interface Collection extends BaseEntity {
  customer_id: string | null;
  amount: number;
  payment_method: string | null;
  collection_date: string; // ISO 8601
}

export interface Business {
  id: string; // uuid
  name: string;
  subscription_status: string;
}

export interface SyncMetadata {
  table_name: string;
  last_sync_timestamp: string; // ISO 8601
}
