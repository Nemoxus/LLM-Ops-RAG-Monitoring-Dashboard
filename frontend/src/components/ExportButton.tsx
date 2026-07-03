"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useSettings } from "@/hooks/useSettings";

interface ExportButtonProps {
  targetRef: React.RefObject<HTMLDivElement | null>;
  csvData?: any[];
  filename: string;
}

export function ExportButton({ targetRef, csvData, filename }: ExportButtonProps) {
  const { data } = useSettings();
  const [exporting, setExporting] = useState(false);

  // Fallback to PNG if preferences aren't loaded yet
  const format = data?.preferences?.export_format ?? "png";

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);

    try {
      if (format === "csv") {
        exportCSV();
      } else if (format === "pdf") {
        await exportPDF();
      } else {
        await exportPNG();
      }
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const exportCSV = () => {
    if (!csvData || csvData.length === 0) {
      alert("No data available to export as CSV.");
      return;
    }

    // Grab headers from the first object
    const headers = Object.keys(csvData[0]);
    const csvContent = [
      headers.join(","), // Header row
      ...csvData.map((row) =>
        headers
          .map((fieldName) => {
            let val = row[fieldName];
            if (val === null || val === undefined) val = "";
            else if (typeof val === "object") val = JSON.stringify(val);
            else val = String(val);

            // Escape quotes and wrap in quotes if there's a comma
            val = val.replace(/"/g, '""');
            if (val.includes(",") || val.includes('"') || val.includes("\n")) {
              val = `"${val}"`;
            }
            return val;
          })
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    downloadBlob(blob, `${filename}.csv`);
  };

  const exportPNG = async () => {
    if (!targetRef.current) return;
    const canvas = await html2canvas(targetRef.current, {
      scale: 2, // High resolution
      useCORS: true,
      backgroundColor: document.documentElement.getAttribute("data-theme") === "dark" ? "#111111" : "#FAFAFA",
    });
    
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${filename}.png`;
    link.click();
  };

  const exportPDF = async () => {
    if (!targetRef.current) return;
    const canvas = await html2canvas(targetRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: document.documentElement.getAttribute("data-theme") === "dark" ? "#111111" : "#FAFAFA",
    });

    const imgData = canvas.toDataURL("image/png");
    
    // A4 dimensions in mm
    const pdf = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    // Calculate aspect ratio to fit the image on the PDF page
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
    
    const finalWidth = imgWidth * ratio;
    const finalHeight = imgHeight * ratio;
    
    // Center the image
    const marginX = (pdfWidth - finalWidth) / 2;
    const marginY = (pdfHeight - finalHeight) / 2;

    pdf.addImage(imgData, "PNG", marginX, marginY, finalWidth, finalHeight);
    pdf.save(`${filename}.pdf`);
  };

  const downloadBlob = (blob: Blob, name: string) => {
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.setAttribute("download", name);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button
      onClick={handleExport}
      disabled={exporting}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        borderRadius: 6,
        fontSize: 13,
        fontWeight: 500,
        color: "var(--text-primary)",
        backgroundColor: "var(--bg-tertiary)",
        border: "1px solid var(--border-default)",
        cursor: exporting ? "not-allowed" : "pointer",
        opacity: exporting ? 0.7 : 1,
        transition: "background-color 150ms ease",
      }}
      onMouseEnter={(e) => {
        if (!exporting) e.currentTarget.style.backgroundColor = "var(--bg-hover)";
      }}
      onMouseLeave={(e) => {
        if (!exporting) e.currentTarget.style.backgroundColor = "var(--bg-tertiary)";
      }}
      title={`Export as ${format.toUpperCase()}`}
    >
      {exporting ? (
        <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />
      ) : (
        <Download size={14} style={{ color: "var(--text-secondary)" }} />
      )}
      Export
    </button>
  );
}
