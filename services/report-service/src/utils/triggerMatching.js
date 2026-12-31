
import axios from 'axios';

const triggerMatching = async (report) => {
    const payload = {
        query_record: {
            record_id: report._id.toString(),
            user_id: report.owner.toString(),
            record_type: "FOUND",
            title: report.title,
            description: report.description,
            category: report.category,
            location: report.location,
            item_date: report.dateFound,
            embedding_text: report.embedding?.text ?? null,
            embedding_image: report.embedding?.image ?? null
        }
    };

    const response = await axios.post(
        `${process.env.AI_SERVICE_URL}/internal/matching`,
        payload,
        {
            headers: {
                "X-Internal-API-Key": process.env.AI_REPORT_API_KEY
            },
            timeout: 120000
        }
    );

    return response.data;
};

export default triggerMatching;
