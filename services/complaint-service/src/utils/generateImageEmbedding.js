
import axios from 'axios';
import AppError from './appError.js';

const generateImageEmbedding = async (imageUrl) => {
    try {
        const response = await axios.post(
            `${process.env.AI_SERVICE_URL}/internal/embeddings/image`,
            { image_url: imageUrl },
            {
                headers: {
                    'X-Internal-API-Key': process.env.AI_COMPLAINT_API_KEY
                },
                timeout: 30000
            }
        );

        const { embedding, model, embedding_version } = response.data;

        if (
            !Array.isArray(embedding) ||
            embedding.length !== 512 ||
            !model ||
            !embedding_version
        ) {
            throw new Error('Invalid image embedding response from AI service');
        }

        return {
            embedding: {
                image: embedding
            },
            embeddingMetadata: {
                imageModel: model,
                imageVersion: embedding_version
            }
        };

    } catch (error) {
        console.error('Image embedding generation failed:', error.message);

        throw new AppError(
            'AI image embedding service is currently unavailable',
            503
        );
    }
};

export default generateImageEmbedding;
