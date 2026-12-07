import axios from "axios";
import { API_ENDPOINTS, BOOKS_API_BASE_URL } from "../config/apiConfig";

const fieldLabels = {
  financial_year: "Financial Year",
  company_name: "Hospital / Company Name",
  short_code: "Short Code",
};

export async function createBook({ financialYear, hospitalName, shortCode }) {
  try {
    const { data } = await axios.post(`${BOOKS_API_BASE_URL.replace(/\/+$/, "")}${API_ENDPOINTS.CREATE_BOOK}`, {
      financial_year: financialYear.trim(),
      company_name: hospitalName.trim(),
      short_code: shortCode.trim(),
    });
    return data;
  } catch (error) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string" && detail) throw new Error(detail, { cause: error });
    if (Array.isArray(detail) && detail.length) {
      throw new Error(detail.map(({ loc, msg }) => {
        const label = fieldLabels[loc?.at(-1)];
        return label ? `${label}: ${msg}` : msg;
      }).join("\n"), { cause: error });
    }
    throw new Error(error.response
      ? `Book creation failed (HTTP ${error.response.status}).`
      : "Could not reach the book service. Check whether the backend is running before trying again.", { cause: error });
  }
}
