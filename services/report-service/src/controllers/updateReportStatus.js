
import Report from "../models/reportModel.js";
import AppError from "../utils/appError.js";

const updateReportStatus = async (req, res) => {
    const { status } = req.validatedBody;

    // Reuse the document loaded by middleware, or fetch it.
    const report = req.report || await Report.findById(
        req.validatedParams.id
    );

    if (!report) {
        throw new AppError("Report not found", 404);
    }

    if (req.isAIService === true) {
        if (
            report.status !== "pending" ||
            status !== "in_progress"
        ) {
            throw new AppError("Invalid AI status transition", 400);
        }
    } else {
        if (
            report.status !== "in_progress" ||
            !["pending", "resolved"].includes(status)
        ) {
            throw new AppError("Invalid admin status transition", 400);
        }
    }

    report.status = status;

    await report.save();

    return res.status(200).json({
        success: true,
        message: "Report status updated successfully",
        report
    });
};

export default updateReportStatus;
