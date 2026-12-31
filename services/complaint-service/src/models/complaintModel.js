import mongoose from "mongoose";

const complaintSchema = new mongoose.Schema({
    owner: {
        type:mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxLength: 150
    },
    description: {
        type: String,
        required: true,
        trim: true,
        maxLength: 2000
    },
    category: {
        type: String,
        required: true,
        trim: true,
        maxLength: 150
    },
    location:{
        type: String,
        required: true,
        trim: true,
        maxLength: 200
    },
    lostDate: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'in_progress', 'resolved'],
        default: 'pending'
    },
    images: [{
    url: {
        type: String,
        required: true
    },
    publicId: {
        type: String,
        required: true
    }
}],
embedding: {
    text: {
        type: [Number],
        default: undefined
    },
    image: {
        type: [Number],
        default: undefined
    }
},
embeddingMetadata: {
    textModel: {
        type: String
    },
    textVersion: {
        type: String
    },
    imageModel: {
        type: String
    },
    imageVersion: {
        type: String
    }
}
}, { timestamps: true });

export default mongoose.model("Complaint", complaintSchema);

