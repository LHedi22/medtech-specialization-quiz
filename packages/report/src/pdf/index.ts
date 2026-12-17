import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import type { ReportView } from "../render";
import { type PdfLabels, ReportDocument } from "./document";

export type { PdfLabels };

/** Renders the report view to a PDF file. Server only. */
export async function reportPdf(r: ReportView, labels: PdfLabels): Promise<Buffer> {
  // renderToBuffer is typed for a <Document> element; ReportDocument returns one.
  return renderToBuffer(
    createElement(ReportDocument, { r, labels }) as Parameters<typeof renderToBuffer>[0],
  );
}
