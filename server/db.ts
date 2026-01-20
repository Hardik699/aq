import { MongoClient, Db } from "mongodb";

let client: MongoClient | null = null;
let db: Db | null = null;
let connectionStatus = "disconnected";

const MONGODB_URI = process.env.MONGODB_URI;

export async function connectDB(): Promise<boolean> {
  if (db) {
    return true;
  }

  try {
    if (!MONGODB_URI) {
      console.error("❌ MONGODB_URI environment variable is not set");
      return false;
    }
    connectionStatus = "connecting";
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db("faction_app");

    // Verify connection by pinging the database
    await db.admin().ping();
    connectionStatus = "connected";
    console.log("✅ Connected to MongoDB");

    // Initialize collections
    await initializeCollections();

    return true;
  } catch (error) {
    connectionStatus = "disconnected";
    console.error("❌ MongoDB connection failed:", error);
    return false;
  }
}

async function initializeCollections() {
  if (!db) return;

  try {
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map((c) => c.name);

    // Create roles collection if it doesn't exist
    if (!collectionNames.includes("roles")) {
      await db.createCollection("roles");
      const rolesData = [
        { role_id: 1, role_name: "Super Admin" },
        { role_id: 2, role_name: "Admin" },
        { role_id: 3, role_name: "Manager" },
        { role_id: 4, role_name: "Vendor" },
        { role_id: 5, role_name: "Viewer" },
      ] as any[];
      await db.collection("roles").insertMany(rolesData);
      console.log("✅ Roles collection initialized");
    }

    // Create permissions collection if it doesn't exist
    if (!collectionNames.includes("permissions")) {
      await db.createCollection("permissions");
      const permissionsData = [
        {
          permission_id: 1,
          permission_key: "dashboard_view",
          description: "View Dashboard",
        },
        {
          permission_id: 2,
          permission_key: "rm_view",
          description: "View Raw Materials",
        },
        {
          permission_id: 3,
          permission_key: "rm_add",
          description: "Add Raw Materials",
        },
        {
          permission_id: 4,
          permission_key: "rm_edit",
          description: "Edit Raw Materials",
        },
        {
          permission_id: 5,
          permission_key: "recipe_view",
          description: "View Recipes",
        },
        {
          permission_id: 6,
          permission_key: "recipe_add",
          description: "Add Recipes",
        },
        {
          permission_id: 7,
          permission_key: "recipe_edit",
          description: "Edit Recipes",
        },
        {
          permission_id: 8,
          permission_key: "category_view",
          description: "View Categories",
        },
        {
          permission_id: 9,
          permission_key: "category_add",
          description: "Add Categories",
        },
        {
          permission_id: 10,
          permission_key: "subcategory_view",
          description: "View SubCategories",
        },
        {
          permission_id: 11,
          permission_key: "subcategory_add",
          description: "Add SubCategories",
        },
        {
          permission_id: 12,
          permission_key: "unit_view",
          description: "View Units",
        },
        {
          permission_id: 13,
          permission_key: "unit_add",
          description: "Add Units",
        },
        {
          permission_id: 14,
          permission_key: "vendor_view",
          description: "View Vendors",
        },
        {
          permission_id: 15,
          permission_key: "vendor_add",
          description: "Add Vendors",
        },
        {
          permission_id: 16,
          permission_key: "vendor_edit",
          description: "Edit Vendors",
        },
        {
          permission_id: 17,
          permission_key: "quotation_view",
          description: "View Quotations",
        },
        {
          permission_id: 18,
          permission_key: "quotation_add",
          description: "Add Quotations",
        },
        {
          permission_id: 19,
          permission_key: "user_manage",
          description: "Manage Users",
        },
      ] as any[];
      await db.collection("permissions").insertMany(permissionsData);
      console.log("✅ Permissions collection initialized");
    }

    // Create role_permissions collection if it doesn't exist
    if (!collectionNames.includes("role_permissions")) {
      await db.createCollection("role_permissions");
      const rolePermissionsData = [
        // Super Admin - All permissions
        { role_id: 1, permission_id: 1 },
        { role_id: 1, permission_id: 2 },
        { role_id: 1, permission_id: 3 },
        { role_id: 1, permission_id: 4 },
        { role_id: 1, permission_id: 5 },
        { role_id: 1, permission_id: 6 },
        { role_id: 1, permission_id: 7 },
        { role_id: 1, permission_id: 8 },
        { role_id: 1, permission_id: 9 },
        { role_id: 1, permission_id: 10 },
        { role_id: 1, permission_id: 11 },
        { role_id: 1, permission_id: 12 },
        { role_id: 1, permission_id: 13 },
        { role_id: 1, permission_id: 14 },
        { role_id: 1, permission_id: 15 },
        { role_id: 1, permission_id: 16 },
        { role_id: 1, permission_id: 17 },
        { role_id: 1, permission_id: 18 },
        { role_id: 1, permission_id: 19 },
        // Admin
        { role_id: 2, permission_id: 1 },
        { role_id: 2, permission_id: 2 },
        { role_id: 2, permission_id: 3 },
        { role_id: 2, permission_id: 4 },
        { role_id: 2, permission_id: 5 },
        { role_id: 2, permission_id: 6 },
        { role_id: 2, permission_id: 7 },
        { role_id: 2, permission_id: 8 },
        { role_id: 2, permission_id: 9 },
        { role_id: 2, permission_id: 12 },
        { role_id: 2, permission_id: 13 },
        { role_id: 2, permission_id: 14 },
        { role_id: 2, permission_id: 15 },
        { role_id: 2, permission_id: 16 },
        { role_id: 2, permission_id: 17 },
        { role_id: 2, permission_id: 18 },
        // Manager
        { role_id: 3, permission_id: 1 },
        { role_id: 3, permission_id: 2 },
        { role_id: 3, permission_id: 5 },
        { role_id: 3, permission_id: 17 },
        // Vendor
        { role_id: 4, permission_id: 14 },
        { role_id: 4, permission_id: 17 },
        // Viewer
        { role_id: 5, permission_id: 1 },
        { role_id: 5, permission_id: 2 },
        { role_id: 5, permission_id: 5 },
      ];
      await db.collection("role_permissions").insertMany(rolePermissionsData);
      console.log("✅ Role Permissions collection initialized");
    }

    // Create users collection if it doesn't exist
    if (!collectionNames.includes("users")) {
      await db.createCollection("users");
    }

    // Ensure default admin user exists with correct structure
    const defaultUser = await db.collection("users").findOne({
      username: "admin",
    });

    if (!defaultUser) {
      // Create a default admin user with role_id 1 (Super Admin)
      await db.collection("users").insertOne({
        username: "admin",
        password: "admin@", // In production, this should be hashed
        email: "admin@faction.local",
        role_id: 1,
        status: "active",
        createdAt: new Date(),
      });
      console.log(
        "✅ Default admin user created with credentials: admin / admin@",
      );
    } else if (!defaultUser.role_id) {
      // Update existing user to have role_id if missing
      await db.collection("users").updateOne(
        { username: "admin" },
        {
          $set: {
            role_id: 1,
            status: "active",
            email: "admin@faction.local",
          },
        },
      );
      console.log("✅ Default admin user updated with role_id and status");
    } else {
      console.log("✅ Default admin user already exists");
    }

    // Create categories collection
    if (!collectionNames.includes("categories")) {
      await db.createCollection("categories");
      // Create unique index on category name
      await db
        .collection("categories")
        .createIndex({ name: 1 }, { unique: true });
      console.log("✅ Categories collection initialized");
    }

    // Create subcategories collection
    if (!collectionNames.includes("subcategories")) {
      await db.createCollection("subcategories");
      // Create unique index on subcategory name within a category
      await db
        .collection("subcategories")
        .createIndex({ name: 1 }, { unique: true });
      console.log("✅ SubCategories collection initialized");
    }

    // Create units collection
    if (!collectionNames.includes("units")) {
      await db.createCollection("units");
      // Create unique index on unit name
      await db.collection("units").createIndex({ name: 1 }, { unique: true });
      console.log("✅ Units collection initialized");
    }

    // Create vendors collection
    if (!collectionNames.includes("vendors")) {
      await db.createCollection("vendors");
      // Create unique index on vendor name
      await db.collection("vendors").createIndex({ name: 1 }, { unique: true });
      console.log("✅ Vendors collection initialized");
    }

    // Create raw materials collection
    if (!collectionNames.includes("raw_materials")) {
      await db.createCollection("raw_materials");
      // Create unique index on RM code
      await db
        .collection("raw_materials")
        .createIndex({ code: 1 }, { unique: true });
      console.log("✅ Raw Materials collection initialized");
    }

    // Create RM vendor prices collection (for price history and vendor-specific pricing)
    if (!collectionNames.includes("rm_vendor_prices")) {
      await db.createCollection("rm_vendor_prices");
      console.log("✅ RM Vendor Prices collection initialized");
    }

    // Create RM price logs collection (for price change tracking)
    if (!collectionNames.includes("rm_price_logs")) {
      await db.createCollection("rm_price_logs");
      console.log("✅ RM Price Logs collection initialized");
    }

    // Create recipes collection
    if (!collectionNames.includes("recipes")) {
      await db.createCollection("recipes");
      // Create unique index on recipe code
      await db.collection("recipes").createIndex({ code: 1 }, { unique: true });
      console.log("✅ Recipes collection initialized");
    }

    // Create recipe items collection (RMs in each recipe)
    if (!collectionNames.includes("recipe_items")) {
      await db.createCollection("recipe_items");
      console.log("✅ Recipe Items collection initialized");
    }

    // Create recipe history collection (snapshots of recipes over time)
    if (!collectionNames.includes("recipe_history")) {
      await db.createCollection("recipe_history");
      console.log("✅ Recipe History collection initialized");
    }

    // Create recipe logs collection (logs for changes in recipes)
    if (!collectionNames.includes("recipe_logs")) {
      await db.createCollection("recipe_logs");
      console.log("✅ Recipe Logs collection initialized");
    }

    // Create quotations collection
    if (!collectionNames.includes("quotations")) {
      await db.createCollection("quotations");
      // Create index on recipe ID for faster queries
      await db.collection("quotations").createIndex({ recipeId: 1 });
      console.log("✅ Quotations collection initialized");
    }

    // Create quotation items collection (RMs in each quotation)
    if (!collectionNames.includes("quotation_items")) {
      await db.createCollection("quotation_items");
      // Create index on quotation ID
      await db.collection("quotation_items").createIndex({ quotationId: 1 });
      console.log("✅ Quotation Items collection initialized");
    }

    // Create quotation logs collection (for tracking vendor changes and edits)
    if (!collectionNames.includes("quotation_logs")) {
      await db.createCollection("quotation_logs");
      // Create index on quotation ID
      await db.collection("quotation_logs").createIndex({ quotationId: 1 });
      console.log("✅ Quotation Logs collection initialized");
    }

    // Create app_data collection if it doesn't exist
    if (!collectionNames.includes("app_data")) {
      await db.createCollection("app_data");
      console.log("✅ App data collection initialized");
    }

    // Create user_modules collection for module-based access control
    if (!collectionNames.includes("user_modules")) {
      await db.createCollection("user_modules");
      // Initialize with admin user having all modules
      const adminUserModules = [
        { user_id: "admin", module_key: "DASHBOARD" },
        { user_id: "admin", module_key: "CATEGORY_UNIT" },
        { user_id: "admin", module_key: "RAW_MATERIAL" },
        { user_id: "admin", module_key: "RAW_MATERIAL_COSTING" },
        { user_id: "admin", module_key: "USER_MANAGEMENT" },
        { user_id: "admin", module_key: "REPORTS" },
        { user_id: "admin", module_key: "SETTINGS" },
      ] as any[];
      await db.collection("user_modules").insertMany(adminUserModules);
      console.log("✅ User modules collection initialized");
    }
  } catch (error) {
    console.error("Error initializing collections:", error);
  }
}

export function getDB(): Db | null {
  return db;
}

export function getConnectionStatus(): string {
  return connectionStatus;
}

export async function disconnectDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    connectionStatus = "disconnected";
    console.log("Disconnected from MongoDB");
  }
}
