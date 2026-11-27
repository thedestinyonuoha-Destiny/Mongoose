const mongoose = require('mongoose')
const postSchema = new mongoose.Schema({
    content: {
        type: String,
        required: true
    },
    media: {
        imageUrl: {
            type: String,
        }, 
        imageId: {
            type: String, 
        }
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true
    }
}, {
    timestamps: true,
})

const postModel = mongoose.model('Posts', postSchema)

module.exports = postModel