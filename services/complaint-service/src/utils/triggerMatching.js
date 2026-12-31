
import axios from 'axios';

const triggerMatching = async (complaint) => {
    const payload = {
        query_record: {
            record_id: complaint._id.toString(),
            user_id: complaint.owner.toString(),
            record_type: "LOST",
            title: complaint.title,
            description: complaint.description,
            category: complaint.category,
            location: complaint.location,
            item_date: complaint.lostDate,
            embedding_text: complaint.embedding?.text ?? null,
            embedding_image: complaint.embedding?.image ?? null
        }
    };

    const response = await axios.post(
        `${process.env.AI_SERVICE_URL}/internal/matching`,
        payload,
        {
            headers: {
                "X-Internal-API-Key": process.env.AI_COMPLAINT_API_KEY
            },
            timeout: 120000
        }
    );

    return response.data;
};

export default triggerMatching;
