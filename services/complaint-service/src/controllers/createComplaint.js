
import Complaint from '../models/complaintModel.js';
import AppError from '../utils/appError.js';
import uploadToCloudinary from '../utils/uploadToCloudinary.js';
import generateEmbedding from '../utils/generateEmbeddings.js';
import generateImageEmbedding from '../utils/generateImageEmbedding.js';
import triggerMatching from '../utils/triggerMatching.js';

const createComplaint = async (req, res) => {
    const { title, description, category, location, lostDate } =
        req.validatedBody;

    if (!title || !description || !category || !location || !lostDate) {
        throw new AppError("Provide all necessary details", 400);
    }

    let image;
    let imageEmbeddingData = {
        embedding: {},
        embeddingMetadata: {}
    };

    if (req.file) {
        image = await uploadToCloudinary(req.file);
    }

    const textEmbeddingData = await generateEmbedding(title, description);

    if (image?.url) {
        imageEmbeddingData = await generateImageEmbedding(image.url);
    }

    const embeddingData = {
        embedding: {
            ...textEmbeddingData.embedding,
            ...imageEmbeddingData.embedding
        },
        embeddingMetadata: {
            ...textEmbeddingData.embeddingMetadata,
            ...imageEmbeddingData.embeddingMetadata
        }
    };

    const complaint = await Complaint.create({
        owner: req.user.userId,
        title,
        description,
        category,
        location,
        lostDate,
        images: image ? [image] : [],
        ...embeddingData
    });

    // Trigger AI matching without blocking complaint submission
triggerMatching(complaint)
    .then(result => {
        console.log("Complaint matching result:", {
            matched: result.matched,
            message: result.message
        });
    })
    .catch(error => {
        console.error(
            "Complaint matching failed:",
            error.response?.data || error.message
        );
    });

    return res.status(201).json({
        success: true,
        message: "Complaint created successfully",
        complaint
    });
};

export default createComplaint;
