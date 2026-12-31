
import Report from '../models/reportModel.js';
import AppError from '../utils/appError.js';
import uploadToCloudinary from '../utils/uploadToCloudinary.js';
import generateEmbedding from '../utils/generateEmbedding.js';
import generateImageEmbedding from '../utils/generateImageEmbedding.js';
import triggerMatching from '../utils/triggerMatching.js';

const createReport = async (req, res) => {
    const { title, description, category, location, dateFound } =
        req.validatedBody;

    if (!title || !description || !category || !location || !dateFound) {
        throw new AppError("Provide all necessary details", 400);
    }

    let image;

    // 1. Upload image to Cloudinary
    if (req.file) {
        image = await uploadToCloudinary(req.file);
    }

    // 2. Generate text embedding using MiniLM
    const textEmbeddingData = await generateEmbedding(title, description);

    // 3. Generate image embedding using CLIP
    let imageEmbeddingData = {
        embedding: {},
        embeddingMetadata: {}
    };

    if (image?.url) {
        imageEmbeddingData = await generateImageEmbedding(image.url);
    }

    // 4. Merge both embedding results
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

    // 5. Save report
    const report = await Report.create({
        owner: req.user.userId,
        title,
        description,
        category,
        location,
        dateFound,
        images: image ? [image] : [],
        ...embeddingData
    });

    // Trigger AI matching without blocking report submission
triggerMatching(report)
    .then(result => {
        console.log("Report matching result:", {
            matched: result.matched,
            message: result.message
        });
    })
    .catch(error => {
        console.error(
            "Report matching failed:",
            error.response?.data || error.message
        );
    });

    return res.status(201).json({
        success: true,
        message: "Report created successfully",
        report
    });
};

export default createReport;
