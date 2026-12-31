import Report from "../models/reportModel.js";
import AppError from "../utils/appError.js";

const authorizeReportMiddleware = async (req, res, next) => {
    try {
        const report = await Report.findById(
            req.validatedParams.id
        );

        if (!report) {
            return next(
                new AppError("Report not found", 404)
            );
        }

        // Admin can access reports belonging to any user.
        if (req.user.role !== "admin") {
            if (report.owner.toString() !== req.user.userId) {
                return next(
                    new AppError(
                        "Report not found or you are not authorized",
                        404
                    )
                );
            }
        }

        if (
            report.status === "resolved" &&
            req.user.role !== "admin"
        ) {
            return next(
                new AppError(
                    "Resolved reports cannot be modified",
                    409
                )
            );
        }

        req.report = report;
        next();

    } catch (error) {
        next(error);
    }
};

export default authorizeReportMiddleware;