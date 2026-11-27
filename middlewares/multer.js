const multer = require('multer')

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, './uploads')
    }, filename: (req, file, cb) => {
        const data = Date.now()
        const randNumber = Math.floor(Math.random() * 1E8);
        const extension = file.originalname.split('.').pop()
        const filename = `IMG_${data}_${randNumber}.${extension}`
        cb(null, filename)
    }
})

const fileFilter = (req, file, cb) => {
    if(file.mimetype.startsWith('image/') || file.mimtype.startsWith('application/pdf') || file.mimetype.startsWith('application/pdf')){
        cb(null, true)
    } else {
        cb(new Error('Only Images and Videos allowed'))
    }
}

const limits = {
    fileSize: 1024 * 1024 * 5
}

const upload = multer({
    storage,
    fileFilter,
    limits
})

module.exports = upload