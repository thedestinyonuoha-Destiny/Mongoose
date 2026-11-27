const router = require('express').Router()

const { register, getAllUsers, getOneUser, updateUser, login, verifyEmail, forgotPassword, resetPassword } = require('../controllers/user.js')

const { authenticate } = require('../middlewares/authorization')
router.post('/register', register)

router.post('/login', login)

router.post('/verify-otp', verifyEmail)

router.post('/forgot-password', forgotPassword)

router.post('/reset-password', resetPassword)

router.get('/getAll', authenticate, getAllUsers)

router.get('/getOne/:id', getOneUser)

router.patch('/update/:id', updateUser)

module.exports = router