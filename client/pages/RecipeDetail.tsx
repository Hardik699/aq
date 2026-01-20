import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Edit2,
  Trash2,
  FileText,
  MoreVertical,
  Plus,
  X,
  Check,
  AlertCircle,
  ChevronDown,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface Unit {
  _id: string;
  name: string;
}

interface Vendor {
  _id: string;
  name: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
}

interface RecipeItem {
  _id?: string;
  rawMaterialId: string;
  rawMaterialName: string;
  rawMaterialCode: string;
  quantity: number;
  unitId?: string;
  unitName?: string;
  price: number;
  vendorId?: string;
  vendorName?: string;
  totalPrice: number;
}

interface Recipe {
  _id: string;
  code: string;
  name: string;
  batchSize: number;
  unitId: string;
  unitName: string;
  yield?: number;
  moisturePercentage?: number;
  totalRawMaterialCost: number;
  pricePerUnit: number;
  createdAt: string;
  updatedAt: string;
  items?: RecipeItem[];
}

interface Quotation {
  _id: string;
  recipeId: string;
  companyName: string;
  reason: string;
  quantity: number;
  unitId: string;
  date: string;
  createdBy: string;
  phoneNumber: string;
  email: string;
  items: RecipeItem[];
  createdAt: string;
}

interface VendorPrice {
  _id: string;
  vendorId: string;
  vendorName: string;
  price: number;
  addedDate: string;
  lastPurchaseDate?: string;
}

interface RecipeLog {
  _id: string;
  recipeId: string;
  fieldChanged: string;
  oldValue: any;
  newValue: any;
  changeDate: string;
  changedBy: string;
}

export default function RecipeDetail() {
  const { recipeId } = useParams();
  const navigate = useNavigate();

  // Data
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [logs, setLogs] = useState<RecipeLog[]>([]);

  // UI State
  const [activeTab, setActiveTab] = useState<
    "information" | "quotation" | "history"
  >("information");
  const [loading, setLoading] = useState(true);
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [showQuotationForm, setShowQuotationForm] = useState(false);
  const [showChangeVendorModal, setShowChangeVendorModal] = useState(false);
  const [selectedItemForVendor, setSelectedItemForVendor] =
    useState<RecipeItem | null>(null);
  const [vendorPrices, setVendorPrices] = useState<VendorPrice[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>("");
  const [quotationItemOverrides, setQuotationItemOverrides] = useState<
    Record<string, { vendorId: string; vendorName: string; price: number }>
  >({});

  // Quotation Form
  const [quotationForm, setQuotationForm] = useState({
    companyName: "",
    reason: "",
    quantity: "",
    date: new Date().toISOString().split("T")[0],
    createdBy: "",
    phoneNumber: "",
    email: "",
    unitId: "",
  });
  const [quotationErrors, setQuotationErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    if (!token) {
      navigate("/");
      return;
    }
    const username = localStorage.getItem("username");
    if (username) {
      setQuotationForm((prev) => ({ ...prev, createdBy: username }));
    }
    fetchAllData();
  }, [recipeId, navigate]);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      if (recipeId) {
        await Promise.all([
          fetchRecipe(),
          fetchUnits(),
          fetchVendors(),
          fetchQuotations(),
          fetchLogs(),
        ]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipe = async () => {
    try {
      const response = await fetch(`/api/recipes`);
      const data = await response.json();
      if (data.success) {
        const found = data.data.find((r: Recipe) => r._id === recipeId);
        if (found) {
          setRecipe(found);
          // Fetch recipe items
          const itemsResponse = await fetch(`/api/recipes/${recipeId}/items`);
          const itemsData = await itemsResponse.json();
          if (itemsData.success) {
            setRecipe((prev) =>
              prev ? { ...prev, items: itemsData.data } : null,
            );
          }
        }
      }
    } catch (error) {
      console.error("Error fetching recipe:", error);
    }
  };

  const fetchUnits = async () => {
    try {
      const response = await fetch("/api/units");
      const data = await response.json();
      if (data.success) setUnits(data.data);
    } catch (error) {
      console.error("Error fetching units:", error);
    }
  };

  const fetchVendors = async () => {
    try {
      const response = await fetch("/api/vendors");
      const data = await response.json();
      if (data.success) setVendors(data.data);
    } catch (error) {
      console.error("Error fetching vendors:", error);
    }
  };

  const fetchQuotations = async () => {
    try {
      if (recipeId) {
        const url = `/api/quotations/recipe/${recipeId}`;
        console.log("Fetching quotations from:", url);
        const response = await fetch(url);

        if (!response.ok) {
          const errorText = await response.text();
          console.error(
            "Failed to fetch quotations - Status:",
            response.status,
            "Response:",
            errorText,
          );
          return;
        }

        const contentType = response.headers.get("content-type");
        if (!contentType?.includes("application/json")) {
          console.error("Invalid content-type:", contentType);
          return;
        }

        const data = await response.json();
        if (data.success) {
          setQuotations(data.data || []);
        } else {
          console.error("API returned error:", data.message);
        }
      }
    } catch (error) {
      console.error("Error fetching quotations:", error);
    }
  };

  const fetchLogs = async () => {
    try {
      if (recipeId) {
        const response = await fetch(`/api/recipes/${recipeId}/logs`);
        const data = await response.json();
        if (data.success) setLogs(data.data);
      }
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  };

  const fetchVendorPricesForRawMaterial = async (rawMaterialId: string) => {
    try {
      const response = await fetch(
        `/api/raw-materials/${rawMaterialId}/vendor-prices`,
      );
      const data = await response.json();
      if (data.success && Array.isArray(data.data)) {
        setVendorPrices(data.data);
      } else {
        setVendorPrices([]);
      }
    } catch (error) {
      console.error("Error fetching vendor prices:", error);
      setVendorPrices([]);
    }
  };

  const handleDeleteRecipe = async () => {
    if (!deletePassword) {
      setDeleteError("Password is required");
      return;
    }

    try {
      const response = await fetch(`/api/recipes/${recipeId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Recipe deleted successfully");
        navigate("/rmc");
      } else {
        setDeleteError(data.message || "Failed to delete");
      }
    } catch (error) {
      setDeleteError("Failed to delete recipe");
    }
  };

  const handleAddQuotation = async () => {
    if (!recipe) return;

    try {
      // Apply vendor overrides to items
      const itemsForQuotation = (recipe.items || []).map(item => {
        const override = quotationItemOverrides[item.rawMaterialId];
        return {
          rawMaterialId: item.rawMaterialId,
          vendorId: override?.vendorId || item.vendorId || "",
          quantity: item.quantity,
          price: override?.price ?? item.price,
        };
      });

      const response = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipeId: recipe._id,
          ...quotationForm,
          quantity: Number(quotationForm.quantity),
          unitId: quotationForm.unitId || recipe.unitId,
          items: itemsForQuotation,
        }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success("Quotation created successfully");
        setShowQuotationForm(false);
        setQuotationForm({
          companyName: "",
          reason: "",
          quantity: "",
          date: new Date().toISOString().split("T")[0],
          createdBy: quotationForm.createdBy,
          phoneNumber: "",
          email: "",
          unitId: "",
        });
        // Clear vendor overrides after successful quotation creation
        setQuotationItemOverrides({});
        fetchQuotations();
      } else {
        toast.error(data.message || "Failed to create quotation");
      }
    } catch (error) {
      toast.error("Failed to create quotation");
    }
  };

  const handleChangeVendor = (newVendorId: string, newPrice: number) => {
    if (!selectedItemForVendor) return;

    // Find the selected vendor's name from vendorPrices
    const selectedVendor = vendorPrices.find(vp => vp.vendorId === newVendorId);
    if (!selectedVendor) return;

    // Store vendor override for this quotation item only
    const itemKey = selectedItemForVendor.rawMaterialId;
    setQuotationItemOverrides(prev => ({
      ...prev,
      [itemKey]: {
        vendorId: newVendorId,
        vendorName: selectedVendor.vendorName,
        price: newPrice,
      },
    }));

    toast.success("Vendor changed successfully");
    setShowChangeVendorModal(false);
    setSelectedItemForVendor(null);
    setSelectedVendorId("");
  };

  const handlePrintRecipePDF = () => {
    if (!recipe) return;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Recipe - ${recipe.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            h1 { color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #f0f0f0; font-weight: bold; }
            .summary { margin-top: 20px; display: flex; justify-content: flex-end; gap: 40px; }
            .info-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin: 20px 0; }
            .info-item { }
            .info-label { color: #666; font-size: 12px; }
            .info-value { font-weight: bold; font-size: 16px; }
          </style>
        </head>
        <body>
          <h1>${recipe.name}</h1>
          <div class="info-grid">
            <div class="info-item">
              <div class="info-label">Recipe Code</div>
              <div class="info-value">${recipe.code}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Batch Size</div>
              <div class="info-value">${recipe.batchSize}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Yield</div>
              <div class="info-value">${recipe.yield}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Moisture %</div>
              <div class="info-value">${recipe.moisturePercentage || "-"}%</div>
            </div>
            <div class="info-item">
              <div class="info-label">Unit</div>
              <div class="info-value">${recipe.unitName}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Total RM Cost</div>
              <div class="info-value" style="color: green;">₹${recipe.totalRawMaterialCost.toFixed(2)}</div>
            </div>
          </div>

          <h2>Recipe Materials</h2>
          <table>
            <thead>
              <tr>
                <th>Raw Material</th>
                <th>Qty</th>
                <th>Unit</th>
                <th style="text-align: right;">Unit Price</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${recipe.items
                ?.map(
                  (item) => `
                <tr>
                  <td>${item.rawMaterialName}<br><small>${item.rawMaterialCode}</small></td>
                  <td>${item.quantity}</td>
                  <td>${item.unitName || "-"}</td>
                  <td style="text-align: right;">₹${item.price.toFixed(2)}</td>
                  <td style="text-align: right;">₹${item.totalPrice.toFixed(2)}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>

          <div class="summary">
            <div>
              <div class="info-label">Total RM Cost</div>
              <div class="info-value" style="color: green;">₹${recipe.totalRawMaterialCost.toFixed(2)}</div>
            </div>
            <div>
              <div class="info-label">Per Unit Price</div>
              <div class="info-value" style="color: green;">₹${recipe.pricePerUnit.toFixed(2)}/${recipe.unitName}</div>
            </div>
          </div>
        </body>
        </html>
      `;
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <p>Loading...</p>
        </div>
      </Layout>
    );
  }

  if (!recipe) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <p>Recipe not found</p>
        </div>
      </Layout>
    );
  }

  const totalRMCost = recipe.totalRawMaterialCost;
  const pricePerUnit = recipe.pricePerUnit;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">{recipe.name}</h1>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/recipe/${recipeId}/edit`)}
              className="p-2 hover:bg-secondary rounded-lg transition"
              title="Edit Recipe"
            >
              <Edit2 size={20} />
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="p-2 hover:bg-destructive/10 text-destructive rounded-lg transition"
            >
              <Trash2 size={20} />
            </button>
            <button
              onClick={handlePrintRecipePDF}
              className="p-2 hover:bg-secondary rounded-lg transition"
              title="Print PDF"
            >
              <FileText size={20} />
            </button>
            <button
              onClick={() => setShowLogsModal(true)}
              className="p-2 hover:bg-secondary rounded-lg transition"
            >
              <MoreVertical size={20} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b">
          <button
            onClick={() => setActiveTab("information")}
            className={`px-4 py-2 font-medium transition ${
              activeTab === "information"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Information
          </button>
          <button
            onClick={() => setActiveTab("quotation")}
            className={`px-4 py-2 font-medium transition ${
              activeTab === "quotation"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Quotation
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 font-medium transition ${
              activeTab === "history"
                ? "border-b-2 border-primary text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Quotation History
          </button>
        </div>

        {/* TAB 1: Information */}
        {activeTab === "information" && (
          <div className="space-y-6">
            {/* Recipe Info Section */}
            <div className="bg-card rounded-lg p-6 border">
              <h2 className="text-xl font-semibold mb-4">Recipe Information</h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">Recipe Code</p>
                  <p className="font-semibold">{recipe.code}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Batch Size</p>
                  <p className="font-semibold">{recipe.batchSize}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Yield</p>
                  <p className="font-semibold">{recipe.yield}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Moisture %</p>
                  <p className="font-semibold">
                    {recipe.moisturePercentage || "-"}%
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Unit</p>
                  <p className="font-semibold">{recipe.unitName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total RM Cost</p>
                  <p className="font-semibold text-green-600">
                    ₹{totalRMCost.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Price per Unit
                  </p>
                  <p className="font-semibold text-green-600">
                    ₹{pricePerUnit.toFixed(2)}/{recipe.unitName}
                  </p>
                </div>
              </div>
            </div>

            {/* RM Table */}
            <div className="bg-card rounded-lg p-6 border">
              <h2 className="text-xl font-semibold mb-4">Recipe Making RM</h2>
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full">
                  <thead className="bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Raw Material
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Qty
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Unit
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Unit Price
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {recipe.items?.map((item) => (
                      <tr
                        key={item._id || item.rawMaterialId}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-4 px-4">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {item.rawMaterialName}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                            {item.rawMaterialCode}
                          </p>
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300 font-medium">
                          {item.quantity}
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300">
                          {item.unitName || "-"}
                        </td>
                        <td className="py-4 px-4 text-right text-slate-900 dark:text-white font-medium">
                          ₹{item.price.toFixed(2)}
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-teal-600 dark:text-teal-400">
                          ₹{item.totalPrice.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary */}
              <div className="flex justify-end gap-8 mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                <div className="text-right">
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                    Total RM Cost
                  </p>
                  <p className="text-xl font-bold text-green-600 dark:text-green-400">
                    ₹{totalRMCost.toFixed(2)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                    Per Unit Price
                  </p>
                  <p className="text-xl font-bold text-green-600 dark:text-green-400">
                    ₹{pricePerUnit.toFixed(2)}/{recipe.unitName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Quotation */}
        {activeTab === "quotation" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Add Quotation</h2>
              <Button
                onClick={() => setShowQuotationForm(!showQuotationForm)}
                size="sm"
              >
                <Plus size={16} className="mr-2" />
                Add Quotation
              </Button>
            </div>

            {/* Quotation Form */}
            {showQuotationForm && (
              <div className="bg-card rounded-lg p-6 border">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      value={quotationForm.companyName}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          companyName: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                      placeholder="Enter company name"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Reason *</label>
                    <input
                      type="text"
                      value={quotationForm.reason}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          reason: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                      placeholder="Enter reason"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Quantity *</label>
                    <input
                      type="number"
                      value={quotationForm.quantity}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          quantity: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                      placeholder="Enter quantity"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Unit *</label>
                    <select
                      value={quotationForm.unitId}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          unitId: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                    >
                      <option value="">-- Select a unit --</option>
                      {units.map((unit) => (
                        <option key={unit._id} value={unit._id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Date *</label>
                    <input
                      type="date"
                      value={quotationForm.date}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          date: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={quotationForm.phoneNumber}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          phoneNumber: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                      placeholder="Enter phone number"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email *</label>
                    <input
                      type="email"
                      value={quotationForm.email}
                      onChange={(e) =>
                        setQuotationForm({
                          ...quotationForm,
                          email: e.target.value,
                        })
                      }
                      className="w-full mt-1 px-3 py-2 border rounded-md bg-input"
                      placeholder="Enter email"
                    />
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    onClick={handleAddQuotation}
                    variant="default"
                    size="sm"
                  >
                    Create Quotation
                  </Button>
                  <Button
                    onClick={() => setShowQuotationForm(false)}
                    variant="outline"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {/* RM Table for Quotation */}
            {showQuotationForm && (
              <div className="bg-card rounded-lg p-6 border">
              <h3 className="text-lg font-semibold mb-4">Recipe Materials</h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full">
                  <thead className="bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Raw Material
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Qty
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Unit
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Unit Price
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Total
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {recipe.items?.map((item) => {
                      const override = quotationItemOverrides[item.rawMaterialId];
                      const displayPrice = override?.price ?? item.price;
                      const displayTotal = item.quantity * displayPrice;

                      return (
                        <tr
                          key={item._id || item.rawMaterialId}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <td className="py-4 px-4">
                            <p className="font-medium text-slate-900 dark:text-white">
                              {item.rawMaterialName}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                              {item.rawMaterialCode}
                            </p>
                            {override && (
                              <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                ✓ Vendor changed
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-4 text-slate-700 dark:text-slate-300 font-medium">
                            {item.quantity}
                          </td>
                          <td className="py-4 px-4 text-slate-700 dark:text-slate-300">
                            {item.unitName || "-"}
                          </td>
                          <td className="py-4 px-4 text-right text-slate-900 dark:text-white font-medium">
                            ₹{displayPrice.toFixed(2)}
                            {override && (
                              <p className="text-xs text-slate-600 dark:text-slate-400 line-through">
                                ₹{item.price.toFixed(2)}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-4 text-right font-semibold text-teal-600 dark:text-teal-400">
                            ₹{displayTotal.toFixed(2)}
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Button
                              onClick={() => {
                                setSelectedItemForVendor(item);
                                setShowChangeVendorModal(true);
                                fetchVendorPricesForRawMaterial(
                                  item.rawMaterialId,
                                );
                              }}
                              variant="outline"
                              size="sm"
                            >
                              Change Vendor
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            )}
          </div>
        )}

        {/* TAB 3: Quotation History */}
        {activeTab === "history" && (
          <div className="bg-card rounded-lg p-6 border">
            <h2 className="text-xl font-semibold mb-4">Quotation History</h2>
            {quotations.length === 0 ? (
              <p className="text-muted-foreground">No quotations found</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full">
                  <thead className="bg-slate-100 dark:bg-slate-700 border-b border-slate-200 dark:border-slate-600">
                    <tr>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Company Name
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Recipe Name
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Qty
                      </th>
                      <th className="text-left py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Unit
                      </th>
                      <th className="text-center py-3 px-4 font-semibold text-slate-900 dark:text-white text-sm">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {quotations.map((q) => (
                      <tr
                        key={q._id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                        onClick={() => navigate(`/quotation/${q._id}`)}
                      >
                        <td className="py-4 px-4 font-medium text-slate-900 dark:text-white">
                          {q.companyName}
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300">
                          {recipe.name}
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300 font-medium">
                          {q.quantity}
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300">
                          {recipe.unitName}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <Button variant="outline" size="sm">
                            View PDF
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Logs Modal */}
      {showLogsModal && (
        <Modal onClose={() => setShowLogsModal(false)}>
          <div className="bg-card rounded-lg p-6 max-w-2xl max-h-96 overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">Recipe Logs</h2>
            {logs.length === 0 ? (
              <p className="text-muted-foreground">No logs found</p>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div key={log._id} className="border rounded-lg p-3 text-sm">
                    <p className="font-semibold">{log.fieldChanged}</p>
                    <p className="text-muted-foreground">
                      {log.oldValue} → {log.newValue}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(log.changeDate).toLocaleString()} by{" "}
                      {log.changedBy}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete Modal */}
      {showDeleteModal && (
        <Modal onClose={() => setShowDeleteModal(false)}>
          <div className="bg-card rounded-lg p-6 max-w-sm">
            <h2 className="text-xl font-semibold mb-4">Delete Recipe</h2>
            <p className="text-muted-foreground mb-4">
              This action cannot be undone. Please enter your password to
              confirm.
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => {
                setDeletePassword(e.target.value);
                setDeleteError("");
              }}
              placeholder="Enter password"
              className="w-full px-3 py-2 border rounded-md bg-input mb-2"
            />
            {deleteError && (
              <p className="text-destructive text-sm mb-4">{deleteError}</p>
            )}
            <div className="flex gap-2">
              <Button
                onClick={handleDeleteRecipe}
                variant="destructive"
                className="flex-1"
              >
                Delete
              </Button>
              <Button
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePassword("");
                  setDeleteError("");
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Change Vendor Modal */}
      {showChangeVendorModal && selectedItemForVendor && (
        <Modal
          onClose={() => {
            setShowChangeVendorModal(false);
            setSelectedVendorId("");
          }}
        >
          <div className="bg-card rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-700">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-card">
              <div>
                <h2 className="text-2xl font-bold">
                  Change Vendor - {selectedItemForVendor.rawMaterialName}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Code: {selectedItemForVendor.rawMaterialCode}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowChangeVendorModal(false);
                  setSelectedVendorId("");
                }}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Current Item Information */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                  Current Information
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                      Quantity
                    </p>
                    <p className="font-bold text-slate-900 dark:text-white text-lg">
                      {selectedItemForVendor.quantity}{" "}
                      <span className="text-sm">
                        {selectedItemForVendor.unitName}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                      Current Price
                    </p>
                    <p className="font-bold text-teal-600 dark:text-teal-400 text-lg">
                      ₹{selectedItemForVendor.price.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                      Total Cost
                    </p>
                    <p className="font-bold text-slate-900 dark:text-white text-lg">
                      ₹{selectedItemForVendor.totalPrice.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                      Current Vendor
                    </p>
                    <p className="font-bold text-slate-900 dark:text-white text-lg">
                      {selectedItemForVendor.vendorName || "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Vendor Selection */}
              {vendorPrices.length === 0 ? (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                  <AlertCircle size={40} className="mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No vendor history found</p>
                  <p className="text-sm mt-2">
                    This raw material has not been purchased from any vendor
                    yet.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-3">
                      Select New Vendor *
                    </label>
                    <select
                      value={selectedVendorId}
                      onChange={(e) => setSelectedVendorId(e.target.value)}
                      className="w-full px-4 py-3 border-2 border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:focus:ring-teal-900"
                    >
                      <option value="">-- Select a vendor --</option>
                      {vendorPrices
                        .reduce((seen: { vendorId: string; vendorName: string }[], vp) => {
                          const exists = seen.some((v) => v.vendorId === vp.vendorId);
                          if (!exists) {
                            seen.push({ vendorId: vp.vendorId, vendorName: vp.vendorName });
                          }
                          return seen;
                        }, [])
                        .map((uniqueVendor) => {
                          const isCurrentVendor =
                            selectedItemForVendor.vendorId ===
                            uniqueVendor.vendorId;
                          return (
                            <option
                              key={uniqueVendor.vendorId}
                              value={uniqueVendor.vendorId}
                            >
                              {uniqueVendor.vendorName}
                              {isCurrentVendor ? " (Current)" : ""}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {/* Selected Vendor Details */}
                  {selectedVendorId && (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-6 border border-green-200 dark:border-green-800">
                      <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
                        Vendor Details
                      </h3>
                      {vendorPrices
                        .filter((vp) => vp.vendorId === selectedVendorId)
                        .map((vendorPrice) => {
                          const vendorDetails = vendors.find(
                            (v) => v._id === vendorPrice.vendorId,
                          );
                          return (
                            <div key={vendorPrice._id} className="space-y-4">
                              <div>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                  Vendor Name
                                </p>
                                <p className="text-lg font-bold text-slate-900 dark:text-white">
                                  {vendorPrice.vendorName}
                                </p>
                              </div>

                              {vendorDetails && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  {vendorDetails.contactPerson && (
                                    <div>
                                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                        Contact Person
                                      </p>
                                      <p className="font-medium text-slate-900 dark:text-white">
                                        {vendorDetails.contactPerson}
                                      </p>
                                    </div>
                                  )}
                                  {vendorDetails.email && (
                                    <div>
                                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                        Email
                                      </p>
                                      <p className="font-medium text-slate-900 dark:text-white break-all">
                                        {vendorDetails.email}
                                      </p>
                                    </div>
                                  )}
                                  {vendorDetails.phone && (
                                    <div>
                                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                        Phone
                                      </p>
                                      <p className="font-medium text-slate-900 dark:text-white">
                                        {vendorDetails.phone}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}

                              <div className="border-t border-green-200 dark:border-green-800 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                    Unit Price
                                  </p>
                                  <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">
                                    ₹{vendorPrice.price.toFixed(2)}
                                  </p>
                                </div>
                                {vendorPrice.lastPurchaseDate && (
                                  <div>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                                      Last Purchase Date
                                    </p>
                                    <p className="text-lg font-medium text-slate-900 dark:text-white">
                                      {new Date(
                                        vendorPrice.lastPurchaseDate,
                                      ).toLocaleDateString("en-IN", {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                      })}
                                    </p>
                                  </div>
                                )}
                              </div>

                              <div className="border-t border-green-200 dark:border-green-800 pt-4">
                                <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                                  New Total Cost
                                </p>
                                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                                  ₹
                                  {(
                                    vendorPrice.price *
                                    selectedItemForVendor.quantity
                                  ).toFixed(2)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      onClick={() => {
                        const selectedVendor = vendorPrices.find(
                          (vp) => vp.vendorId === selectedVendorId,
                        );
                        if (selectedVendor) {
                          handleChangeVendor(
                            selectedVendorId,
                            selectedVendor.price,
                          );
                        }
                      }}
                      disabled={!selectedVendorId}
                      variant="default"
                      className="flex-1"
                    >
                      <Check size={16} className="mr-2" />
                      Submit Change
                    </Button>
                    <Button
                      onClick={() => {
                        setShowChangeVendorModal(false);
                        setSelectedVendorId("");
                      }}
                      variant="outline"
                      className="flex-1"
                    >
                      <X size={16} className="mr-2" />
                      Cancel
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </Modal>
      )}
    </Layout>
  );
}
