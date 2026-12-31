import { z } from "zod";

const updateComplaintStatusSchema = z.strictObject({
    status: z.enum(["pending", "in_progress", "resolved"])
});

export default updateComplaintStatusSchema;