// src/services/staffService.js
import axios from 'axios';
import { API_BASE_URL } from '../config/apiConfig';

// Get all staff members
export const getAllStaff = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/staff/`);
    return response.data || [];
  } catch (error) {
    console.error('Error fetching staff:', error);
    throw error;
  }
};

// Get staff by ID
export const getStaffById = async (id) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/staff/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching staff:', error);
    throw error;
  }
};

// Get staff by clinic ID
export const getStaffByClinicId = async (clinicId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/api/staff/?clinic_id=${clinicId}`);
    return response.data || [];
  } catch (error) {
    console.error('Error fetching staff by clinic:', error);
    throw error;
  }
};

// Create staff - Using FormData
export const createStaff = async (staffData) => {
  try {
    const formData = new FormData();
    
    // Append all fields - backend expects Form data
    formData.append("clinic_id", staffData.clinic_id || "");
    formData.append("staff_code", staffData.staff_code || "");
    formData.append("first_name", staffData.first_name || "");
    formData.append("branch_id", staffData.branch_id || "");
    formData.append("department_id", staffData.department_id || "");
    formData.append("user_id", staffData.user_id || "");
    formData.append("last_name", staffData.last_name || "");
    formData.append("gender", staffData.gender || "");
    formData.append("dob", staffData.dob || "");
    formData.append("mobile", staffData.mobile || "");
    formData.append("email", staffData.email || "");
    formData.append("address_line1", staffData.address_line1 || "");
    formData.append("address_line2", staffData.address_line2 || "");
    formData.append("city", staffData.city || "");
    formData.append("state", staffData.state || "");
    formData.append("country", staffData.country || "");
    formData.append("pincode", staffData.pincode || "");
    formData.append("designation", staffData.designation || "");
    formData.append("joining_date", staffData.joining_date || "");
    formData.append("status", staffData.status || "ACTIVE");

    const response = await axios.post(`${API_BASE_URL}/api/staff/`, formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error creating staff:', error);
    throw error;
  }
};

// Update staff - Using FormData
export const updateStaff = async (id, staffData) => {
  try {
    const formData = new FormData();
    
    // Append all fields - backend expects Form data
    formData.append("clinic_id", staffData.clinic_id || "");
    formData.append("staff_code", staffData.staff_code || "");
    formData.append("first_name", staffData.first_name || "");
    formData.append("branch_id", staffData.branch_id || "");
    formData.append("department_id", staffData.department_id || "");
    formData.append("user_id", staffData.user_id || "");
    formData.append("last_name", staffData.last_name || "");
    formData.append("gender", staffData.gender || "");
    formData.append("dob", staffData.dob || "");
    formData.append("mobile", staffData.mobile || "");
    formData.append("email", staffData.email || "");
    formData.append("address_line1", staffData.address_line1 || "");
    formData.append("address_line2", staffData.address_line2 || "");
    formData.append("city", staffData.city || "");
    formData.append("state", staffData.state || "");
    formData.append("country", staffData.country || "");
    formData.append("pincode", staffData.pincode || "");
    formData.append("designation", staffData.designation || "");
    formData.append("joining_date", staffData.joining_date || "");
    formData.append("status", staffData.status || "ACTIVE");

    const response = await axios.put(`${API_BASE_URL}/api/staff/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error updating staff:', error);
    throw error;
  }
};

// Delete staff (soft delete)
export const deleteStaff = async (id) => {
  try {
    const response = await axios.delete(`${API_BASE_URL}/api/staff/${id}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting staff:', error);
    throw error;
  }
};

const PERSONNEL_API = API_BASE_URL.replace(/\/+$/, "") + "/api/staff";
const personnelApi = axios.create({ baseURL: PERSONNEL_API });
const profileKey = "emedics-personnel-profile-crud-v1";
const historyKey = "emedics-personnel-history-v1";
const bundleKey = "emedics-personnel-transaction-v29";

const workbookFields = {
  email: "E-Mail",
  care_of_phone_1: "Care_Of_Phone-1",
  care_of_phone_2: "Care_Of_Phone-2",
  course_long_name: "Course_LongName",
  dob: "DOB",
};

function workbookRow(row) {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [
    workbookFields[key] ?? key.split("_").map((part) => part === "id" ? "ID" : part[0].toUpperCase() + part.slice(1)).join("_"),
    value ?? "",
  ]));
}

const apiFields = Object.fromEntries(Object.entries(workbookFields).map(([api, ui]) => [ui, api]));

function apiRow(row) {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [apiFields[key] ?? key.toLowerCase(), value]));
}

function workbookRecord(data) {
  const { designation_history, qualification_history, history_id_map, revision, ...profile } = data;
  return {
    profile: workbookRow(profile),
    designations: designation_history.map(workbookRow),
    qualifications: qualification_history.map(workbookRow),
    historyIds: history_id_map,
    revision,
  };
}

personnelApi.interceptors.response.use(undefined, (error) => {
  const detail = error.response?.data?.detail;
  return Promise.reject(new Error(
    typeof detail === "string" ? detail : "Personnel request failed. Check the backend and try again.",
    { cause: error },
  ));
});

export async function createPersonnelReferenceStorage(signal) {
  const [{ data: directory }, { data: lookups }] = await Promise.all([
    personnelApi.get("", { params: { include_hidden: true, include_history: true }, signal }),
    personnelApi.get("/lookups", { signal }),
  ]);
  const records = directory.staff.map(workbookRecord);
  const revisions = new Map(records.map((record) => [record.profile.Staff_ID, record.revision]));
  const bundle = {
    Staff_Profile: records.map((record) => record.profile),
    Designation_History: records.flatMap((record) => record.designations),
    Qualification_History: records.flatMap((record) => record.qualifications),
  };

  return {
    lookups,
    getItem(key) {
      if (key === profileKey) return JSON.stringify(bundle.Staff_Profile);
      if (key === historyKey || key === bundleKey) return JSON.stringify(bundle);
      return null;
    },
    setItem() {
      // The reference controller's initialization mirrors are in memory only.
    },
    async save(profile, designations, qualifications) {
      const id = profile.Staff_ID;
      const values = apiRow(profile);
      if (profile.Photo) delete values.photo;
      else values.photo = null;
      const payload = {
        ...values,
        designation_history: designations.map(apiRow),
        qualification_history: qualifications.map(apiRow),
        expected_revision: revisions.get(id),
      };
      const { data } = revisions.has(id)
        ? await personnelApi.put("/" + encodeURIComponent(id), payload)
        : await personnelApi.post("", payload);
      const result = workbookRecord(data);
      revisions.set(data.staff_id, data.revision);
      if (profile.Photo?.startsWith("data:image/")) {
        try {
          const image = await fetch(profile.Photo).then((response) => response.blob());
          const form = new FormData();
          form.append("file", image, "photo");
          const { data: uploaded } = await personnelApi.post("/" + encodeURIComponent(data.staff_id) + "/photo", form);
          result.profile.Photo = uploaded.photo;
          revisions.set(data.staff_id, uploaded.revision);
        } catch (failure) {
          result.attachmentError = "Profile saved. Photo upload failed: " + failure.message;
        }
      }
      return result;
    },
    async hide(id) {
      await personnelApi.delete("/" + encodeURIComponent(id));
      const { data } = await personnelApi.get("/" + encodeURIComponent(id));
      revisions.set(id, data.revision);
      return workbookRecord(data);
    },
    photoUrl(id) {
      return PERSONNEL_API + "/" + encodeURIComponent(id) + "/photo";
    },
    async uploadDocument(id, kind, historyId, file) {
      const form = new FormData();
      form.append("kind", kind);
      form.append("history_id", historyId);
      form.append("file", file, file.name || "document.pdf");
      const { data } = await personnelApi.post("/" + encodeURIComponent(id) + "/documents", form);
      revisions.set(id, data.revision);
      return data.filename;
    },
    async readDocument(id, name) {
      const { data } = await personnelApi.get(
        "/" + encodeURIComponent(id) + "/documents/" + encodeURIComponent(name), { responseType: "blob" },
      );
      return data;
    },
  };
}
