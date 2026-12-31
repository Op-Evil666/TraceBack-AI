
import Complaint from "../models/complaintModel.js";
import AppError from "../utils/appError.js";

const updateComplaintStatus = async (req, res) => {
    const { status } = req.validatedBody;

    // Reuse the document loaded by middleware, or fetch it.
    const complaint = req.complaint || await Complaint.findById(
        req.validatedParams.id
    );

    if (!complaint) {
        throw new AppError("Complaint not found", 404);
    }

    if (req.isAIService === true) {
        if (
            complaint.status !== "pending" ||
            status !== "in_progress"
        ) {
            throw new AppError("Invalid AI status transition", 400);
        }
    } else {
        if (
            complaint.status !== "in_progress" ||
            !["pending", "resolved"].includes(status)
        ) {
            throw new AppError("Invalid admin status transition", 400);
        }
    }

    complaint.status = status;

    await complaint.save();

    return res.status(200).json({
        success: true,
        message: "Complaint status updated successfully",
        complaint
    });
};

export default updateComplaintStatus;
