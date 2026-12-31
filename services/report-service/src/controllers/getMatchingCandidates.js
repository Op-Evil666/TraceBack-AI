import Report from "../models/reportModel.js";

const getMatchingCandidates = async (req, res) => {
    const limit = Math.min(
        Math.max(Number.parseInt(req.query.limit, 10) || 100, 1),
        100
    );

    const reports = await Report.find({ status: "pending" })
        .select(
            "owner title description category location dateFound embedding"
        )
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

    res.status(200).json({
        success: true,
        candidates: reports.map(item => ({
            record_id: item._id.toString(),
            user_id: item.owner.toString(),
            record_type: "FOUND",
            title: item.title,
            description: item.description,
            category: item.category,
            location: item.location,
            item_date: item.dateFound,
            embedding_text: item.embedding?.text,
            embedding_image: item.embedding?.image
        }))
    });
};

export default getMatchingCandidates;