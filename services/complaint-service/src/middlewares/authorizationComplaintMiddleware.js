import Complaint from "../models/complaintModel.js";
import AppError from "../utils/appError.js";

const authorizeComplaintMiddleware = async (req, res, next) => {
    try {
        const complaint = await Complaint.findById(
            req.validatedParams.id
        );

        if (!complaint) {
            return next(
                new AppError("Complaint not found", 404)
            );
        }

        // Admin can access complaints belonging to any user.
        if (req.user.role !== "admin") {
            if (complaint.owner.toString() !== req.user.userId) {
                return next(
                    new AppError(
                        "Complaint not found or you are not authorized",
                        404
                    )
                );
            }
        }

        if (
            complaint.status === "resolved" &&
            req.user.role !== "admin"
        ) {
            return next(
                new AppError(
                    "Resolved complaints cannot be modified",
                    409
                )
            );
        }

        req.complaint = complaint;
        next();

    } catch (error) {
        next(error);
    }
};

export default authorizeComplaintMiddleware;