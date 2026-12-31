import { z } from "zod";

const updateReportStatusSchema = z.strictObject({
    status: z.enum(["pending", "in_progress", "resolved"])
});

export default updateReportStatusSchema;