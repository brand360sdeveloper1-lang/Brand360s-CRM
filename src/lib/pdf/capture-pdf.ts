"use client";

/**
 * Wait for all <img> elements inside an HTML container to finish loading
 * so logos, trust QR badges, and stamps render reliably in captured PDFs.
 */
export async function waitForElementImages(container: HTMLElement, timeoutMs = 4000): Promise<void> {
  const images = Array.from(container.querySelectorAll("img"));
  if (images.length === 0) return;

  await Promise.race([
    Promise.all(
      images.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete && img.naturalWidth > 0) {
              resolve();
              return;
            }
            const done = () => {
              img.removeEventListener("load", done);
              img.removeEventListener("error", done);
              resolve();
            };
            img.addEventListener("load", done);
            img.addEventListener("error", done);
          })
      )
    ),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Render a DOM element into a base64-encoded PDF using html2pdf.js
 * matching the exact Download PDF output.
 */
export async function captureElementToPdfBase64(
  element: HTMLElement,
  filename: string
): Promise<{ filename: string; contentBase64: string }> {
  await waitForElementImages(element);

  const html2pdf = (await import("html2pdf.js")).default;
  const opt = {
    margin: [10, 10, 10, 10] as [number, number, number, number],
    filename,
    image: { type: "jpeg" as const, quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const },
  };

  const dataUri: string = await html2pdf().from(element).set(opt).outputPdf("datauristring");
  const base64Marker = "base64,";
  const idx = dataUri.indexOf(base64Marker);
  const contentBase64 = idx >= 0 ? dataUri.slice(idx + base64Marker.length) : dataUri;

  if (!contentBase64) {
    throw new Error("Generated PDF content was empty.");
  }

  return { filename, contentBase64 };
}
