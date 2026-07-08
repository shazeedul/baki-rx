import * as SQLite from 'expo-sqlite';

export type LedgerEntry = {
  id: string;
  type: 'sale' | 'collection';
  amount: number;
  date: string;
  description?: string;
  payment_method?: string;
};

/**
 * Calculates the outstanding balance (baki) for a specific customer.
 * balance = SUM(sales.amount) - SUM(collections.amount)
 * 
 * balance > 0 -> customer owes pharmacy
 * balance <= 0 -> customer is settled or has credit
 */
export async function calculateCustomerBalance(db: SQLite.SQLiteDatabase, customerId: string, businessId: string): Promise<number> {
  const salesResult = await db.getFirstAsync<{ total_sales: number }>(
    `SELECT SUM(amount) as total_sales FROM sales WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL`,
    [customerId, businessId]
  );
  
  const collectionsResult = await db.getFirstAsync<{ total_collections: number }>(
    `SELECT SUM(amount) as total_collections FROM collections WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL`,
    [customerId, businessId]
  );

  const totalSales = salesResult?.total_sales || 0;
  const totalCollections = collectionsResult?.total_collections || 0;
  
  return totalSales - totalCollections;
}

/**
 * Retrieves all customers with their computed baki balance.
 */
export async function getCustomersWithBalances(db: SQLite.SQLiteDatabase, businessId: string) {
  // Aggregate query to calculate balance per customer in one go
  return await db.getAllAsync(`
    SELECT 
      c.*,
      COALESCE((SELECT SUM(amount) FROM sales s WHERE s.customer_id = c.id AND s.business_id = c.business_id AND s.deleted_at IS NULL), 0) -
      COALESCE((SELECT SUM(amount) FROM collections col WHERE col.customer_id = c.id AND col.business_id = c.business_id AND col.deleted_at IS NULL), 0) as balance
    FROM customers c
    WHERE c.business_id = ? AND c.deleted_at IS NULL
    ORDER BY c.name ASC
  `, [businessId]);
}

/**
 * Retrieves a merged, chronological ledger for a given customer.
 */
export async function getCustomerLedger(db: SQLite.SQLiteDatabase, customerId: string, businessId: string): Promise<LedgerEntry[]> {
  const query = `
    SELECT id, 'sale' as type, amount, sale_date as date, description, NULL as payment_method
    FROM sales
    WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL
    UNION ALL
    SELECT id, 'collection' as type, amount, collection_date as date, NULL as description, payment_method
    FROM collections
    WHERE customer_id = ? AND business_id = ? AND deleted_at IS NULL
    ORDER BY date DESC
  `;
  return await db.getAllAsync<LedgerEntry>(query, [customerId, businessId, customerId, businessId]);
}
