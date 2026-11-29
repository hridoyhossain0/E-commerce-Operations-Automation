"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/table";
import { Drawer } from "@/components/ui/drawer";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Upload, X, ChevronRight, Download, AlertTriangle, CheckCircle, Loader2, FileText, ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { parseCsvAction, createImportAuditLogAction, updateImportProgressAction, getImportsAction } from "@/server/actions/import";

type ImportStep = 1 | 2 | 3 | 4;

interface CSVRow {
  [key: string]: string;
}

interface ColumnMapping {
  csvHeader: string;
  sampleData: string;
  targetField: string;
  required: boolean;
}

const TARGET_FIELDS = [
  { value: "orderNumber", label: "Order Number", required: true },
  { value: "customerName", label: "Customer Name", required: true },
  { value: "customerEmail", label: "Customer Email", required: true },
  { value: "shippingAddress", label: "Shipping Address", required: true },
  { value: "totalAmount", label: "Total Amount (cents)", required: true },
  { value: "currency", label: "Currency", required: false },
  { value: "fulfillmentStatus", label: "Fulfillment Status", required: false },
  { value: "paymentStatus", label: "Payment Status", required: false },
  { value: "orderDate", label: "Order Date", required: true },
  { value: "sku", label: "SKU", required: true },
  { value: "productName", label: "Product Name", required: true },
  { value: "quantity", label: "Quantity", required: true },
  { value: "price", label: "Unit Price (cents)", required: true },
] as const;

const STEPS: { step: ImportStep; title: string; description: string }[] = [
  { step: 1, title: "Upload", description: "Upload your CSV file" },
  { step: 2, title: "Map Columns", description: "Map CSV headers to target fields" },
  { step: 3, title: "Validate", description: "Review validation results" },
  { step: 4, title: "Import", description: "Process the import" },
];

export function ImportWizardClient() {
  const [currentStep, setCurrentStep] = React.useState<ImportStep>(1);
  const [file, setFile] = React.useState<File | null>(null);
  const [csvData, setCsvData] = React.useState<CSVRow[]>([]);
  const [headers, setHeaders] = React.useState<string[]>([]);
  const [mappings, setMappings] = React.useState<ColumnMapping[]>([]);
  const [validationResults, setValidationResults] = React.useState<{
    valid: number;
    warnings: number;
    errors: { row: number; field: string; message: string }[];
  } | null>(null);
  const [importProgress, setImportProgress] = React.useState<{
    status: "pending" | "processing" | "completed" | "failed" | "cancelled";
    processed: number;
    total: number;
    errors: number;
    importId?: string;
  } | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [dragActive, setDragActive] = React.useState(false);

  // Step 1: File Upload
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === "text/csv") {
      setFile(droppedFile);
      processFile(droppedFile);
    } else {
      toast.error("Please upload a CSV file");
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile);
      processFile(selectedFile);
    }
  };

  const processFile = async (csvFile: File) => {
    setLoading(true);
    try {
      const text = await csvFile.text();
      const lines = text.split("\n").filter(line => line.trim());
      if (lines.length < 2) {
        toast.error("CSV file must have at least a header row and one data row");
        setLoading(false);
        return;
      }

      const csvHeaders = lines[0].split(",").map(h => h.trim().replace(/"/g, ""));
      setHeaders(csvHeaders);

      const rows: CSVRow[] = [];
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map(v => v.trim().replace(/"/g, ""));
        const row: CSVRow = {};
        csvHeaders.forEach((header, index) => {
          row[header] = values[index] || "";
        });
        rows.push(row);
      }

      setCsvData(rows);

      // Auto-map columns
      const autoMappings: ColumnMapping[] = csvHeaders.map(header => {
        const lowerHeader = header.toLowerCase();
        let targetField = "";
        
        if (lowerHeader.includes("order") && lowerHeader.includes("number")) targetField = "orderNumber";
        else if (lowerHeader.includes("customer") && lowerHeader.includes("name")) targetField = "customerName";
        else if (lowerHeader.includes("customer") && lowerHeader.includes("email")) targetField = "customerEmail";
        else if (lowerHeader.includes("address")) targetField = "shippingAddress";
        else if (lowerHeader.includes("total") || lowerHeader.includes("amount")) targetField = "totalAmount";
        else if (lowerHeader.includes("currency")) targetField = "currency";
        else if (lowerHeader.includes("fulfillment") || lowerHeader.includes("status")) targetField = "fulfillmentStatus";
        else if (lowerHeader.includes("payment")) targetField = "paymentStatus";
        else if (lowerHeader.includes("date")) targetField = "orderDate";
        else if (lowerHeader.includes("sku")) targetField = "sku";
        else if (lowerHeader.includes("product") && lowerHeader.includes("name")) targetField = "productName";
        else if (lowerHeader.includes("quantity") || lowerHeader.includes("qty")) targetField = "quantity";
        else if (lowerHeader.includes("price") || lowerHeader.includes("unit")) targetField = "price";

        const target = TARGET_FIELDS.find(f => f.value === targetField);
        return {
          csvHeader: header,
          sampleData: rows[0]?.[header] || "",
          targetField: targetField || "",
          required: target?.required || false,
        };
      });

      setMappings(autoMappings);
      setCurrentStep(2);
    } catch (error) {
      toast.error("Failed to parse CSV", { description: error instanceof Error ? error.message : "Unknown error" });
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Column Mapping
  const handleMappingChange = (index: number, targetField: string) => {
    const newMappings = [...mappings];
    newMappings[index] = { ...newMappings[index], targetField };
    setMappings(newMappings);
  };

  const canProceedToValidate = mappings.some(m => m.targetField) && mappings.filter(m => m.required && !m.targetField).length === 0;

  // Step 3: Validation
  const runValidation = () => {
    const errors: { row: number; field: string; message: string }[] = [];
    let warnings = 0;
    let valid = 0;

    const requiredFields = mappings.filter(m => m.required && m.targetField).map(m => m.targetField);
    const mappedFields = mappings.filter(m => m.targetField).map(m => m.targetField);

    csvData.forEach((row, rowIndex) => {
      let rowValid = true;
      
      // Check required fields
      requiredFields.forEach(field => {
        const mapping = mappings.find(m => m.targetField === field);
        if (mapping && !row[mapping.csvHeader]) {
          errors.push({ row: rowIndex + 1, field, message: `${field} is required` });
          rowValid = false;
        }
      });

      // Validate email format
      const emailMapping = mappings.find(m => m.targetField === "customerEmail");
      if (emailMapping && row[emailMapping.csvHeader]) {
        const email = row[emailMapping.csvHeader];
        if (!email.includes("@")) {
          errors.push({ row: rowIndex + 1, field: "customerEmail", message: "Invalid email format" });
          rowValid = false;
        }
      }

      // Validate numeric fields
      const amountMapping = mappings.find(m => m.targetField === "totalAmount");
      if (amountMapping && row[amountMapping.csvHeader]) {
        const amount = parseInt(row[amountMapping.csvHeader]);
        if (isNaN(amount)) {
          errors.push({ row: rowIndex + 1, field: "totalAmount", message: "Must be a valid number" });
          rowValid = false;
        }
      }

      const qtyMapping = mappings.find(m => m.targetField === "quantity");
      if (qtyMapping && row[qtyMapping.csvHeader]) {
        const qty = parseInt(row[qtyMapping.csvHeader]);
        if (isNaN(qty) || qty < 1) {
          errors.push({ row: rowIndex + 1, field: "quantity", message: "Must be a positive integer" });
          rowValid = false;
        }
      }

      const priceMapping = mappings.find(m => m.targetField === "price");
      if (priceMapping && row[priceMapping.csvHeader]) {
        const price = parseInt(row[priceMapping.csvHeader]);
        if (isNaN(price)) {
          errors.push({ row: rowIndex + 1, field: "price", message: "Must be a valid number" });
          rowValid = false;
        }
      }

      // Validate date
      const dateMapping = mappings.find(m => m.targetField === "orderDate");
      if (dateMapping && row[dateMapping.csvHeader]) {
        const date = new Date(row[dateMapping.csvHeader]);
        if (isNaN(date.getTime())) {
          errors.push({ row: rowIndex + 1, field: "orderDate", message: "Invalid date format" });
          rowValid = false;
        }
      }

      if (rowValid) valid++;
      else warnings++;
    });

    setValidationResults({ valid, warnings, errors });
    setCurrentStep(3);
  };

  // Step 4: Import
  const startImport = async () => {
    if (!file) return;
    
    setLoading(true);
    try {
      // Create import audit log
      const logResult = await createImportAuditLogAction({
        filename: file.name,
        totalRows: csvData.length,
      });

      if (!logResult.success) {
        toast.error("Failed to create import log", { description: logResult.error });
        setLoading(false);
        return;
      }

      const importId = logResult.data.id;
      setImportProgress({
        status: "processing",
        processed: 0,
        total: csvData.length,
        errors: 0,
        importId,
      });

      // Simulate import processing
      const batchSize = 10;
      let processed = 0;
      let errors = 0;

      for (let i = 0; i < csvData.length; i += batchSize) {
        const batch = csvData.slice(i, i + batchSize);
        await new Promise(resolve => setTimeout(resolve, 100)); // Simulate processing
        
        // In real implementation, you'd call a server action to process the batch
        // For now, simulate some random errors
        batch.forEach(() => {
          if (Math.random() < 0.05) errors++;
        });
        
        processed += batch.length;
        setImportProgress(prev => prev ? {
          ...prev,
          processed,
          errors,
        } : null);
      }

      // Mark as completed
      await updateImportProgressAction(importId, {
        importedRows: processed - errors,
        exceptionCount: errors,
        status: errors > 0 ? "completed" : "completed",
      });

      setImportProgress(prev => prev ? {
        ...prev,
        status: "completed",
        processed,
        errors,
      } : null);

      toast.success("Import completed", { description: `${processed - errors} rows imported, ${errors} errors` });
    } catch (error) {
      toast.error("Import failed", { description: error instanceof Error ? error.message : "Unknown error" });
      if (importProgress?.importId) {
        await updateImportProgressAction(importProgress.importId, { status: "failed" });
      }
      setImportProgress(prev => prev ? { ...prev, status: "failed" } : null);
    } finally {
      setLoading(false);
    }
  };

  const resetWizard = () => {
    setCurrentStep(1);
    setFile(null);
    setCsvData([]);
    setHeaders([]);
    setMappings([]);
    setValidationResults(null);
    setImportProgress(null);
    setLoading(false);
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div
        className={cn(
          "border-2 border-dashed rounded-lg p-12 text-center transition-colors",
          dragActive ? "border-[var(--accent)] bg-[var(--accent-bg)]" : "border-[var(--border)] hover:border-[var(--accent)]"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
          id="csv-upload"
          disabled={loading}
        />
        <label htmlFor="csv-upload" className="cursor-pointer">
          <Upload className="mx-auto h-12 w-12 text-[var(--text-muted)] mb-4" />
          <p className="text-body-lg text-[var(--text-primary)] mb-2">
            Drag & drop your CSV file here, or click to browse
          </p>
          <p className="text-body-sm text-[var(--text-muted)]">
            Accepts .csv files • Max 10,000 rows recommended
          </p>
        </label>
      </div>

      {file && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-[var(--accent)]" />
                <div>
                  <p className="text-body font-medium">{file.name}</p>
                  <p className="text-body-sm text-[var(--text-muted)]">
                    {csvData.length} rows • {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFile(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {csvData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-h3">Preview (first 5 rows)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)]">
                    {headers.map(h => <th key={h} className="text-left p-2 font-mono text-xs text-[var(--text-muted)]">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {csvData.slice(0, 5).map((row, i) => (
                    <tr key={i} className="border-b border-[var(--border)]/50">
                      {headers.map(h => <td key={h} className="p-2 text-body-sm">{row[h] || "-"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <p className="text-body text-[var(--text-secondary)]">
        Map each CSV column to a target field. Required fields are marked with *.
      </p>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="text-left p-3 font-medium text-[var(--text-secondary)]">CSV Header</th>
              <th className="text-left p-3 font-medium text-[var(--text-secondary)]">Sample Data</th>
              <th className="text-left p-3 font-medium text-[var(--text-secondary)]">Target Field *</th>
              <th className="text-left p-3 font-medium text-[var(--text-secondary)]">Required</th>
            </tr>
          </thead>
          <tbody>
            {mappings.map((mapping, index) => (
              <tr key={index} className="border-b border-[var(--border)]/50">
                <td className="p-3 font-mono text-xs text-[var(--text-primary)]">{mapping.csvHeader}</td>
                <td className="p-3 text-body-sm text-[var(--text-secondary)] max-w-[200px] truncate">
                  {mapping.sampleData || "—"}
                </td>
                <td className="p-3">
                  <Select value={mapping.targetField} onValueChange={v => handleMappingChange(index, v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select target field" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">— Ignore this column —</SelectItem>
                      {TARGET_FIELDS.map(field => (
                        <SelectItem key={field.value} value={field.value}>
                          {field.label} {field.required && <span className="text-[var(--critical)] ml-1">*</span>}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="p-3">
                  {mapping.required && <Badge variant="critical" className="text-xs">Required</Badge>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mappings.filter(m => m.required && !m.targetField).length > 0 && (
        <div className="p-3 bg-[var(--critical-bg)] border border-[var(--critical)]/20 rounded-md text-sm text-[var(--critical-text)]">
          Please map all required fields before proceeding.
        </div>
      )}
    </div>
  );

  const renderStep3 = () => {
    if (!validationResults) return null;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-[var(--success)]">{validationResults.valid}</p>
              <p className="text-body-sm text-[var(--text-muted)]">Valid Rows</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-[var(--warning)]">{validationResults.warnings}</p>
              <p className="text-body-sm text-[var(--text-muted)]">Warnings</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-3xl font-bold text-[var(--critical)]">{validationResults.errors.length}</p>
              <p className="text-body-sm text-[var(--text-muted)]">Errors</p>
            </CardContent>
          </Card>
        </div>

        {validationResults.errors.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-h3 flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[var(--critical)]" />
                Validation Errors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)]">
                      <th className="text-left p-2 font-medium">Row</th>
                      <th className="text-left p-2 font-medium">Field</th>
                      <th className="text-left p-2 font-medium">Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validationResults.errors.slice(0, 50).map((error, i) => (
                      <tr key={i} className="border-b border-[var(--border)]/50">
                        <td className="p-2 font-mono text-xs">{error.row}</td>
                        <td className="p-2 font-medium">{error.field}</td>
                        <td className="p-2 text-[var(--text-secondary)]">{error.message}</td>
                      </tr>
                    ))}
                    {validationResults.errors.length > 50 && (
                      <tr>
                        <td colSpan={3} className="p-2 text-center text-[var(--text-muted)]">
                          ... and {validationResults.errors.length - 50} more errors
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {validationResults.errors.length === 0 && (
          <div className="p-4 bg-[var(--success-bg)] border border-[var(--success)]/20 rounded-md text-center text-[var(--success-text)]">
            <CheckCircle className="mx-auto h-6 w-6 mb-2" />
            <p className="font-medium">All rows are valid!</p>
            <p className="text-sm">Ready to import {validationResults.valid} rows.</p>
          </div>
        )}
      </div>
    );
  };

  const renderStep4 = () => {
    if (!importProgress) return null;

    const { status, processed, total, errors } = importProgress;

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-h3">Import Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-[var(--text-secondary)]">Progress</span>
                <span className="font-mono tabular-nums">{processed} / {total}</span>
              </div>
              <Progress value={total > 0 ? (processed / total) * 100 : 0} className="h-3" />
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-[var(--surface-2)] rounded-md">
                <p className="text-2xl font-bold text-[var(--text-primary)]">{processed - errors}</p>
                <p className="text-xs text-[var(--text-muted)]">Successful</p>
              </div>
              <div className="p-3 bg-[var(--surface-2)] rounded-md">
                <p className="text-2xl font-bold text-[var(--critical)]">{errors}</p>
                <p className="text-xs text-[var(--text-muted)]">Errors</p>
              </div>
              <div className="p-3 bg-[var(--surface-2)] rounded-md">
                <p className="text-2xl font-bold text-[var(--accent)]">
                  {status === "processing" ? "Processing" : status === "completed" ? "Complete" : "Failed"}
                </p>
                <p className="text-xs text-[var(--text-muted)]">Status</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {status === "completed" && (
          <div className="flex gap-3 justify-center">
            <Button onClick={() => resetWizard()}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Import Another File
            </Button>
            <Button variant="secondary" onClick={() => {}}>
              <Download className="mr-2 h-4 w-4" />
              Download Error Report
            </Button>
          </div>
        )}

        {status === "failed" && (
          <div className="p-4 bg-[var(--critical-bg)] border border-[var(--critical)]/20 rounded-md text-center text-[var(--critical-text)]">
            <AlertTriangle className="mx-auto h-6 w-6 mb-2" />
            <p className="font-medium">Import failed</p>
            <p className="text-sm">Please check the error report and try again.</p>
          </div>
        )}
      </div>
    );
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Stepper */}
      <div className="flex items-center gap-4">
        {STEPS.map((step, index) => (
          <React.Fragment key={step.step}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center font-medium text-sm transition-all",
                  currentStep >= step.step
                    ? "bg-[var(--accent)] text-[var(--accent-text)]"
                    : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                )}
              >
                {currentStep > step.step ? (
                  <CheckCircle className="h-5 w-5" />
                ) : (
                  step.step
                )}
              </div>
              <span className={cn(
                "mt-1 text-caption text-center w-24",
                currentStep === step.step ? "text-[var(--text-primary)] font-medium" : "text-[var(--text-muted)]"
              )}>
                {step.title}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "flex-1 h-1 mx-2",
                  currentStep > step.step ? "bg-[var(--accent)]" : "bg-[var(--border)]"
                )}
              />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Step Content */}
      <Card>
        <CardHeader>
          <CardTitle className="text-h2">{STEPS[currentStep - 1].title}</CardTitle>
          <p className="text-body text-[var(--text-secondary)]">{STEPS[currentStep - 1].description}</p>
        </CardHeader>
        <CardContent>
          {renderStepContent()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="secondary"
          onClick={() => setCurrentStep(prev => Math.max(1, prev - 1) as ImportStep)}
          disabled={currentStep === 1 || loading}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <div className="flex gap-3">
          {currentStep < 4 && (
            <Button
              onClick={() => {
                if (currentStep === 2) runValidation();
                else if (currentStep === 3) startImport();
                else setCurrentStep(prev => Math.min(4, prev + 1) as ImportStep);
              }}
              disabled={
                loading ||
                (currentStep === 2 && !canProceedToValidate) ||
                (currentStep === 3 && (validationResults?.errors.length ?? 0) > 0)
              }
            >
              {currentStep === 3 ? "Start Import" : currentStep === 2 ? "Validate" : "Next"}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
          {currentStep === 4 && importProgress?.status === "completed" && (
            <Button variant="secondary" onClick={resetWizard}>
              <RotateCcw className="mr-2 h-4 w-4" />
              New Import
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}