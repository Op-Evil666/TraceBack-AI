
import { api } from "./api";

// Update report status (admin only)
const updateReportStatus = async (reportId, status) => {
  const response = await api.patch(
    `/reports/${encodeURIComponent(reportId)}/status`,
    { status }
  );

  return response.data;
};

// Update complaint status (admin only)
const updateComplaintStatus = async (complaintId, status) => {
  const response = await api.patch(
    `/complaints/${encodeURIComponent(complaintId)}/status`,
    { status }
  );

  return response.data;
};

export {
  updateReportStatus,
  updateComplaintStatus,
};
