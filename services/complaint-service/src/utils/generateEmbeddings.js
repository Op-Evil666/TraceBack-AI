
import axios from 'axios';
import AppError from './appError.js';

const generateEmbedding = async (title, description) => {
    try {
        const response = await axios.post(
            `${process.env.AI_SERVICE_URL}/internal/embeddings/text`,
            { title, description },
            {
                headers: {
                    'X-Internal-API-Key': process.env.AI_COMPLAINT_API_KEY
                },
                timeout: 15000
            }
        );

        const { embedding, model, embedding_version } = response.data;

        if (
            !Array.isArray(embedding) ||
            embedding.length !== 384 ||
            !model ||
            !embedding_version
        ) {
            throw new Error('Invalid embedding response from AI service');
        }

        return {
            embedding: {
                text: embedding
            },
            embeddingMetadata: {
                textModel: model,
                textVersion: embedding_version
            }
        };

    } catch (error) {
        console.error('Embedding generation failed:', error.message);

        throw new AppError(
            'AI embedding service is currently unavailable',
            503
        );
    }
};

export default generateEmbedding;
