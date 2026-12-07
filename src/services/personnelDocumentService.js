const databaseName = "emedic.personnel-documents.v1";
const storeName = "documents";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Document storage is unavailable. Close other E-Medic tabs and retry."));
  });
}

async function documentRequest(mode, operation) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      const request = operation(transaction.objectStore(storeName));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Document storage operation failed."));
    });
  } finally {
    database.close();
  }
}

export function getPersonnelDocument(reference) {
  return documentRequest("readonly", (store) => store.get(reference.id));
}

export function removePersonnelDocument(reference) {
  return documentRequest("readwrite", (store) => store.delete(reference.id));
}

// Keep original PDFs intact. Wrap an image in a one-page PDF so its actual
// format matches the standardized filename.
function jpegToPdf(jpeg, width, height) {
  const scale = Math.min(595 / width, 842 / height, 1);
  const pageWidth = (width * scale).toFixed(2);
  const pageHeight = (height * scale).toFixed(2);
  const content = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Photo Do Q\n`;
  const objects = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Photo 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`, jpeg, "\nendstream"],
    [`<< /Length ${content.length} >>\nstream\n${content}endstream`],
  ];
  const chunks = ["%PDF-1.4\n"];
  const offsets = [];
  let length = chunks[0].length;
  for (const [index, object] of objects.entries()) {
    offsets.push(length);
    const parts = [`${index + 1} 0 obj\n`, ...object, "\nendobj\n"];
    chunks.push(...parts);
    length += parts.reduce((total, part) => total + (typeof part === "string" ? part.length : part.size), 0);
  }
  const xref = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  chunks.push(`xref\n0 6\n0000000000 65535 f \n${xref}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
}

export async function personnelDocumentPdf(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Choose a document up to 25 MB.");
  if (await file.slice(0, 5).text() === "%PDF-") return new Blob([file], { type: "application/pdf" });
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PDF, JPEG, PNG, or WebP document.");
  }
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!jpeg) throw new Error("The selected image could not be converted to PDF.");
    return jpegToPdf(jpeg, canvas.width, canvas.height);
  } finally {
    image.close();
  }
}

export async function storePersonnelDocument(file, filename, sequence) {
  const pdf = await personnelDocumentPdf(file);
  const reference = { id: crypto.randomUUID(), filename, sequence };
  await documentRequest("readwrite", (store) => store.add(pdf, reference.id));
  return reference;
}
