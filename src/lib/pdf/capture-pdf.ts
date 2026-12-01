"use client";

/**
 * Exact printable inner width for A4 (210mm) with 6mm left & right margins.
 * Must match [data-pdf-capture-host] width so html2pdf's container never clips content.
 */
export const PDF_HOST_WIDTH = "198mm";

/**
 * Wait for webfonts and all <img> elements inside an HTML container to finish
 * loading & decoding so logos, trust QR badges, stamps, and typography render sharply.
 */
export async function waitForPdfAssets(container: HTMLElement, timeoutMs = 6000): Promise<void> {
  if (typeof document !== "undefined" && (document as any).fonts?.ready) {
    await Promise.race([
      (document as any).fonts.ready.catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]);
  }

  const images = Array.from(container.querySelectorAll("img"));
  if (images.length === 0) return;

  await Promise.race([
    Promise.all(
      images.map(
        (img) =>
          new Promise<void>((resolve) => {
            const finish = () => {
              if (typeof img.decode === "function") {
                img.decode().catch(() => {}).finally(resolve);
              } else {
                resolve();
              }
            };

            if (img.complete) {
              finish();
              return;
            }
            const done = () => {
              img.removeEventListener("load", done);
              img.removeEventListener("error", done);
              finish();
            };
            img.addEventListener("load", done);
            img.addEventListener("error", done);
          })
      )
    ),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

function buildHtml2PdfOptions(filename: string) {
  return {
    margin: [6, 6, 6, 6] as [number, number, number, number],
    filename,
    image: { type: "png" as const, quality: 1.0 },
    pagebreak: {
      mode: ["avoid-all", "css", "legacy"] as const,
      avoid: [".pdf-avoid-break", "tr", "img"],
    },
    html2canvas: {
      scale: 2.5,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1024,
      logging: false,
    },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const, compress: true },
  };
}

/**
 * Render a DOM element into a sharp, lossless A4 base64-encoded PDF for email attachment.
 */
export async function captureElementToPdfBase64(
  element: HTMLElement,
  filename: string
): Promise<{ filename: string; contentBase64: string }> {
  await waitForPdfAssets(element);

  const html2pdf = (await import("html2pdf.js")).default;
  const opt = buildHtml2PdfOptions(filename);

  const dataUri: string = await html2pdf().from(element).set(opt as any).outputPdf("datauristring");
  const base64Marker = "base64,";
  const idx = dataUri.indexOf(base64Marker);
  const contentBase64 = idx >= 0 ? dataUri.slice(idx + base64Marker.length) : dataUri;

  if (!contentBase64) {
    throw new Error("Generated PDF content was empty.");
  }

  return { filename, contentBase64 };
}

/**
 * Render and immediately download a DOM element as a crisp A4 PDF file.
 */
export async function downloadElementAsPdf(element: HTMLElement, filename: string): Promise<void> {
  await waitForPdfAssets(element);

  const html2pdf = (await import("html2pdf.js")).default;
  const opt = buildHtml2PdfOptions(filename);

  await html2pdf().from(element).set(opt as any).save();
}
