import { useMemo, useState } from "react";
import api from "../api/axios.js";
import {
  ArchiveRestore,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RefreshCcw,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "../components/common/Badge.jsx";
import { Button } from "../components/common/Button.jsx";
import { Card } from "../components/common/Card.jsx";
import { ConfirmDialog } from "../components/common/Modal.jsx";
import { useData } from "../context/DataContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { useOnlineStatus } from "../hooks/useOnlineStatus.js";
import { PWAInstallButton } from "../pwa/PWAInstallPrompt.jsx";
import { dataService } from "../services/dataService.js";
import {
  exportToCSV,
  formatDateTime,
  formatINR,
  parseCSV,
} from "../utils/formatters.js";

export function SettingsPage() {
  const {
    members,
    events,
    contributions,
    expenses,
    contact,
    privacyPolicies,
    commitMembersImport,
    commitGeneralContributionsImport,
    restoreRecord,
    clearSampleData,
    resetToSampleData,
  } = useData();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  const [importMode, setImportMode] = useState("members");
  const [rawCSV, setRawCSV] = useState("");
  const [previewItems, setPreviewItems] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewDataColumns, setPreviewDataColumns] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const archivedRecords = useMemo(() => {
    return [
      ...members
        .filter((m) => m.isArchived)
        .map((m) => ({
          entityType: "member",
          id: m.id,
          label: `${m.memberNo} — ${m.name}`,
          detail: m.membershipType,
          archivedAt: m.archivedAt,
        })),
      ...events
        .filter((e) => e.isArchived)
        .map((e) => ({
          entityType: "event",
          id: e.id,
          label: e.name,
          detail: e.status,
          archivedAt: e.archivedAt,
        })),
      ...contributions
        .filter((c) => c.isArchived)
        .map((c) => ({
          entityType: "contribution",
          id: c.id,
          label: `${c.donorName} (${formatINR(c.amount)})`,
          detail: c.contributionType,
          archivedAt: c.archivedAt,
        })),
      ...expenses
        .filter((e) => e.isArchived)
        .map((e) => ({
          entityType: "expense",
          id: e.id,
          label: `${e.category} — ${e.paidTo} (${formatINR(e.amount)})`,
          detail: e.description,
          archivedAt: e.archivedAt,
        })),
    ];
  }, [members, events, contributions, expenses]);

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedExtensions = ["csv", "xlsx", "xls", "pdf"];

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!extension || !allowedExtensions.includes(extension)) {
      toast.error("Please upload CSV, XLSX, XLS or PDF file.");
      e.target.value = "";
      return;
    }

    setSelectedFile(file);
    setImportFileName(file.name);

    // CSV can still be previewed directly in the browser.
    if (extension === "csv") {
      const reader = new FileReader();

      reader.onload = (ev) => {
        const text = String(ev.target?.result || "");

        setRawCSV(text);
        runPreview(text, importMode);
      };

      reader.readAsText(file);
    } else {
      // Excel/PDF will be processed by Node.js backend.
      setRawCSV("");
      setPreviewItems([]);
    }
  };
  // ==============================
  // Preview Members Data
  // ==============================
  const handlePreviewFile = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first.");
      return;
    }

    try {
      setIsUploading(true);

      const formData = new FormData();

      formData.append("file", selectedFile);
      formData.append("importMode", importMode);

      const response = await api.post("/imports/preview", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      response.data.rows = response.data.rows.map((item, index) => ({
        ...item,
        "Member No": item["Member No"],
        Name: item.Name.includes("-")
          ? item.Name.split("-")[0].trim()
          : item.Name || "—",
        Address: item.Name.includes("-")
          ? item.Name.split("-")[1].trim()
          : item.Address || "—",
      }));

      setPreviewDataColumns(Object.keys(response.data.rows[0] || {}));
      setPreviewItems(response.data.rows);

      toast.success("File processed successfully. Please review the data.");
    } catch (error) {
      console.error(error);

      toast.error(error.response?.data?.message || "Unable to read this file.");
    } finally {
      setIsUploading(false);
    }
  };

  // ===============================
  // HANDLES CONTRIBUTION DATA
  // ===============================

  const handlePreviewContributionFile = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first.");
      return;
    }

    try {
      setIsUploading(true);

      const formData = new FormData();

      formData.append("file", selectedFile);
      formData.append("importMode", "contributions");

      const response = await api.post("/contributions/preview", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      console.log("Contribution Preview Response:", response);

      setPreviewDataColumns(Object.keys(response.data.rows[0] || {}));
      setPreviewItems(response.data.rows);

      toast.success("File processed successfully. Please review the data.");
    } catch (error) {
      console.error(error);

      toast.error(error.response?.data?.message || "Unable to read this file.");
    } finally {
      setIsUploading(false);
    }
  };

  function camelToTitle(str) {
    return str
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (char) => char.toUpperCase());
  }

  const runPreview = (csvText, mode) => {
    const { rows } = parseCSV(csvText);
    if (rows.length === 0) {
      setPreviewItems([]);
      toast.warning(
        "No data rows detected in CSV. Ensure the first row contains column headers.",
      );
      return;
    }
    const evaluated =
      mode === "members"
        ? dataService.previewMembersImport(rows)
        : dataService.previewGeneralContributionsImport(rows);
    setPreviewItems(evaluated);
  };

  const validPreviewItems = previewItems.filter((item) => item.isValid);
  const invalidPreviewItems = previewItems.filter((item) => !item.isValid);

  const downloadTemplate = (type) => {
    if (type === "members") {
      exportToCSV(
        "maagic_members_import_template",
        [
          { key: "memberNo", label: "Member No." },
          { key: "name", label: "Name" },
          { key: "membershipType", label: "Membership Type" },
          { key: "email", label: "Email" },
          { key: "passYear", label: "Pass Year" },
          { key: "dob", label: "DOB" },
          { key: "address", label: "Address" },
          { key: "mobile", label: "Mobile" },
        ],
        [
          {
            memberNo: "A0092",
            name: "Example Alumnus Name",
            membershipType: "Life Member",
            email: "",
            passYear: "1992",
            dob: "",
            address: "Barabanki, UP",
            mobile: "9839000001",
          },
        ],
      );
    } else {
      exportToCSV(
        "maagic_general_contributions_template",
        [
          { key: "memberName", label: "Member Name" },
          { key: "amount", label: "Amount" },
          { key: "date", label: "Date" },
          { key: "paymentMethod", label: "Payment Method" },
          { key: "reference", label: "Reference" },
        ],
        [
          {
            memberName: "Aafaq Ali",
            amount: "2100",
            date: "2026-01-15",
            paymentMethod: "Bank Transfer",
            reference: "",
          },
        ],
      );
    }
    toast.info("CSV template downloaded.");
  };

  const exportFullBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      organization: "MAAGIC – Members of Alumni Association of GIC BBK",
      members,
      events,
      contributions,
      expenses,
      contact,
      privacyPolicies,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `maagic_admin_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Full JSON data backup downloaded.");
  };

  const handleConfirmSystemAction = () => {
    if (confirmAction === "clear_sample") {
      clearSampleData();
      toast.success(
        "Removed all demo sample records. Your imported/manual data was preserved.",
      );
    } else if (confirmAction === "reset_sample") {
      resetToSampleData();
      toast.info("Restored initial demo sample dataset.");
    }
    setConfirmAction(null);
  };

  const handleConfirmImport = async () => {
    try {
      const rows = previewItems || [];

      if (!rows.length) {
        toast.error("No member data available to import.");
        return;
      }

      setIsUploading(true);
      if (importMode === "members") {
        const response = await api.post("/members/bulk", {
          rows,
        });

        if (response.data?.success) {
          const result = response.data.results;

          toast.success(
            `${result.inserted} new members imported successfully.`,
          );

          console.log("Bulk Import Result:", result);

          // Clear import preview
          setFilePreview(null);
          setSelectedFile(null);
          setImportFileName("");
          setPreviewItems([]);
          setRawCSV("");

          // Refresh existing member data
          // Use your existing refresh/reload function here
          // if your current SettingsPage already has one.
        } else {
          toast.error(response.data?.message || "Unable to import members.");
        }
      } else if (importMode === "contributions") {
        const response = await api.post("/contributions/bulk", {
          rows,
        });

        if (response.data?.success) {
          const result = response.data.results;

          toast.success(
            `${result.inserted} new contributions imported successfully.`,
          );

          console.log("Bulk Import Result:", result);

          // Clear import preview
          setFilePreview(null);
          setSelectedFile(null);
          setImportFileName("");
          setPreviewItems([]);
          setRawCSV("");

          // Refresh existing member data
          // Use your existing refresh/reload function here
          // if your current SettingsPage already has one.
        } else {
          toast.error(response.data?.message || "Unable to import contributions.");
        }
      } else {
        return;
      }
    } catch (error) {
      console.error("BULK MEMBER IMPORT ERROR:", error);

      toast.error(error.response?.data?.message || "Unable to import members.");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Settings, Data Import &amp; PWA App
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Import official MAAGIC member data from CSV, Excel or PDF files,
          restore archived records, and manage PWA installation.
        </p>
      </div>

      {/* Section 1: CSV Import Wizard */}
      <Card
        title="Import Existing MAAGIC Data"
        subtitle="Upload CSV -> Preview & Validate -> Confirm Import. Original Member Nos. and blank fields are preserved verbatim."
      >
        <div className="space-y-5">
          {/* Import Type Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setImportMode("members");
                  setPreviewItems([]);
                }}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  importMode === "members"
                    ? "bg-white text-navy-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Members Data
              </button>
              {/* <button
                type="button"
                onClick={() => {
                  setImportMode("eventContributions");
                  setPreviewItems([]);
                }}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  importMode === "eventContributions"
                    ? "bg-white text-navy-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Event Contributions
              </button> */}
              <button
                type="button"
                onClick={() => {
                  setImportMode("contributions");
                  setPreviewItems([]);
                }}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  importMode === "contributions"
                    ? "bg-white text-navy-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Contributions
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              icon={FileSpreadsheet}
              onClick={() => downloadTemplate(importMode)}
            >
              Download {importMode === "members" ? "Members" : "Contributions"}{" "}
              CSV Template
            </Button>
          </div>

          {/* Expected Columns Info */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
            {importMode === "members" ? (
              <p>
                <strong>Expected Member CSV Headers:</strong> Member No., Name,
                Membership Type (Life Member / General Member), Email, Pass
                Year, DOB, Address, Mobile. Irregular Member Nos. (e.g., A0092,
                A0103) and blank optional cells are imported exactly as provided
                without auto-correction.
              </p>
            ) : (
              <p>
                <strong>
                  Expected General Member Contributions CSV Headers:
                </strong>{" "}
                Member Name, Amount (plus optional Date, Payment Method,
                Reference, Notes). Totals are calculated dynamically from
                imported rows—never hardcoded.
              </p>
            )}
          </div>

          {/* File Upload + Paste Area */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label className="flex min-h-[130px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center transition-colors hover:border-navy-700 hover:bg-navy-50/30">
                <Upload className="h-6 w-6 text-navy-800" />
                <span className="mt-2 text-sm font-semibold text-slate-900">
                  Choose your Document File
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  {importFileName ||
                    "Click to browse document from your device"}
                </span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls,.pdf,text/csv,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="lg:col-span-7 space-y-2">
              <label
                htmlFor="csv-paste-area"
                className="block text-xs font-medium text-slate-700"
              >
                Or Paste CSV Content Directly
              </label>
              <textarea
                id="csv-paste-area"
                rows={4}
                value={rawCSV}
                onChange={(e) => setRawCSV(e.target.value)}
                placeholder={
                  importMode === "members"
                    ? "Member No.,Name,Membership Type,Email,Pass Year,DOB,Address,Mobile\nA0092,Sample Name,Life Member,,1992,,Barabanki,9839012345"
                    : "Member Name,Amount\nAafaq Ali,2100\nAbu Bakar Dr.,500"
                }
                className="w-full rounded-lg border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 focus:border-navy-900 focus:outline-none focus:ring-2 focus:ring-navy-900/15"
              />
              {console.log("importMode:- ", importMode)}
              <Button
                variant="secondary"
                size="sm"
                icon={CheckCircle2}
                onClick={
                  importMode === "members"
                    ? handlePreviewFile
                    : handlePreviewContributionFile
                }
                disabled={!selectedFile || isUploading}
              >
                {isUploading ? "Reading File..." : "Preview & Validate File"}
              </Button>
            </div>
          </div>

          {/* Validation Preview Table */}
          {previewItems.length > 0 && (
            <div className="space-y-4 border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone="navy">Total Rows: {previewItems.length}</Badge>
                  <Badge tone="green">Valid: {validPreviewItems.length}</Badge>
                  {invalidPreviewItems.length > 0 && (
                    <Badge tone="red">
                      Errors: {invalidPreviewItems.length}
                    </Badge>
                  )}
                  {importMode === "contributions" && (
                    <Badge tone="amber">
                      Preview Sum:{" "}
                      {formatINR(
                        validPreviewItems.reduce(
                          (s, it) => s + (Number(it.record.amount) || 0),
                          0,
                        ),
                      )}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPreviewItems([]);
                      setRawCSV("");
                      setImportFileName("");
                    }}
                  >
                    Cancel Import
                  </Button>
                  <Button
                    variant="success"
                    size="sm"
                    icon={CheckCircle2}
                    disabled={previewItems.length === 0}
                    onClick={handleConfirmImport}
                  >
                    Confirm &amp; Import {validPreviewItems.length} Valid Row(s)
                  </Button>
                </div>
              </div>

              <div className="max-h-80 overflow-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      {previewDataColumns?.map((header, index) => (
                        <th key={index} className="px-3 py-2">
                          {camelToTitle(header)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewItems.map((item) => (
                      <tr
                        key={item.rowNumber}
                        className={item.isValid ? "bg-white" : "bg-rose-50/50"}
                      >
                        {previewDataColumns?.map((header, index) => (
                          <td key={index} className="px-3 py-2">
                            {item[header]}
                          </td>
                        ))}

                        {/* {importMode === "members" ? (
                          <>
                            <td className="px-3 py-2 font-mono text-slate-500">
                              #{item['Member No'] || item.rowNumber}
                            </td>
                            <td className="px-3 py-2 font-medium">
                              {item.Name}
                            </td>
                            <td className="px-3 py-2">
                              {item['Membership Type'] || "—"}
                            </td>
                            <td className="px-3 py-2 font-mono">
                              {item.Mobile || "—"}
                            </td>
                            <td className="px-3 py-2 font-mono">
                              {item.Address}
                            </td>
                            <td className="px-3 py-2 font-mono">
                              {item['Pass Year'] || "—"}
                            </td>
                            <td className="px-3 py-2 font-mono">
                              {item['DOB'] || "—"}
                            </td>
                            <td className="px-3 py-2 font-mono">
                              {item['Email'] || "—"}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-3 py-2 font-medium">
                              {item.memberName || "—"}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold">
                              {formatINR(item.amount)}
                            </td>
                            <td className="px-3 py-2">{item.date}</td>
                          </>
                        )} */}
                        {/* <td className="px-3 py-2">
                          {Object.values(item?.errors)?.length > 0 ? (
                            <span className="font-medium text-rose-700">
                              {Object.values(item.errors).join(" ")}
                            </span>
                          ) : item?.warnings?.length > 0 ? (
                            <span className="text-amber-700">
                              {item?.warnings?.join(" ")}
                            </span>
                          ) : (
                            <span className="text-emerald-700">
                              Ready to import
                            </span>
                          )}
                        </td> */}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Section 2: PWA & Storage Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card
          title="Progressive Web App (PWA) & Offline Mode"
          subtitle="Install MAAGIC Admin on Android, iOS, or Desktop for standalone launch"
        >
          <div className="space-y-4 text-sm text-slate-600">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-4 w-4 text-navy-800" />
                <span className="text-xs font-medium text-slate-800">
                  Network Connectivity
                </span>
              </div>
              <Badge tone={isOnline ? "green" : "amber"}>
                {isOnline ? "Online" : "Offline (Cached Mode)"}
              </Badge>
            </div>
            <p className="text-xs leading-relaxed">
              The application shell, icons, and stylesheets are cached via
              Service Worker so MAAGIC Admin loads reliably even with poor or
              intermittent mobile connectivity. All records are persisted
              locally and structured for clean migration to Firebase, Supabase,
              or a REST API backend.
            </p>
            <div>
              <PWAInstallButton showAlwaysInSettings />
            </div>
          </div>
        </Card>

        <Card
          title="Data Backup & Demo Dataset Controls"
          subtitle="Separate sample data cleanly from your official MAAGIC records"
        >
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Before importing official MAAGIC PDF/CSV registers, you can clear
              the initial demo sample records without affecting any manually
              added or imported records.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                variant="outline"
                size="sm"
                icon={Download}
                onClick={exportFullBackup}
              >
                Download JSON Backup
              </Button>
              <Button
                variant="warning"
                size="sm"
                icon={Trash2}
                onClick={() => setConfirmAction("clear_sample")}
              >
                Clear Sample Data Only
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={RefreshCcw}
                onClick={() => setConfirmAction("reset_sample")}
              >
                Restore Demo Dataset
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Section 3: Soft-Archived Records Recovery */}
      <Card
        title="Archived Records (Soft Delete Recovery)"
        subtitle="Deleted members, events, contributions, and expenses are safely archived for auditability"
      >
        {archivedRecords.length === 0 ? (
          <div className="flex items-center gap-2.5 text-sm text-slate-500">
            <Database className="h-4 w-4 text-slate-400" />
            <span>No archived records.</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {archivedRecords.map((item) => (
              <div
                key={`${item.entityType}_${item.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="slate">{item.entityType}</Badge>
                    <span className="text-sm font-semibold text-slate-900">
                      {item.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.detail}
                    {item.archivedAt
                      ? ` · Archived ${formatDateTime(item.archivedAt)}`
                      : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  icon={ArchiveRestore}
                  onClick={() => {
                    restoreRecord(item.entityType, item.id);
                    toast.success(`Restored archived ${item.entityType}.`);
                  }}
                >
                  Restore
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmSystemAction}
        title={
          confirmAction === "clear_sample"
            ? "Clear Demo Sample Data"
            : "Restore Demo Dataset"
        }
        message={
          confirmAction === "clear_sample"
            ? "Remove all sample/demo records?"
            : "Reset local storage to the initial sample dataset?"
        }
        detail={
          confirmAction === "clear_sample"
            ? "Manually entered and CSV-imported MAAGIC records will remain untouched."
            : "This will overwrite current local records with the initial testing dataset."
        }
        confirmLabel={
          confirmAction === "clear_sample"
            ? "Clear Sample Data"
            : "Restore Demo Data"
        }
        variant={confirmAction === "clear_sample" ? "warning" : "danger"}
      />
    </div>
  );
}
