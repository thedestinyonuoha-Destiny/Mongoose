const router = require('express').Router()

const { createPost } = require('../controllers/post.js')
const upload = require('../middlewares/multer')

router.post('/createPost/:userId', upload.array('media', 15), createPost)


module.exports = router