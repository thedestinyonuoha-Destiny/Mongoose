const userModel = require('../models/user.js')
const bcrypt = require('bcrypt');
const sendEmail = require('../utils/email.js')
const otp_generator = require('otp-generator')
const jwt = require('jsonwebtoken')

const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (user) {
      return res.status(400).json({
        message: `User with Email: ${email} already exists`
      });
    }

    const saltedRounds = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, saltedRounds);

    const otp = otp_generator.generate(6, {
      lowerCaseAlphabets: false,
      upperCaseAlphabets: false,
      specialChars: false
    });

    const data = {
      firstName,
      lastName,
      email: email.toLowerCase(),
      password: hashedPassword,
      isVerified: false,
      otp,
      otpExpires: Date.now() + 10 * 60 * 1000 
    };

    const newUser = await userModel.create(data);

    const emailContent = {
      name: newUser.firstName,
      email: newUser.email,
      subject: 'Verify Your Email',
      htmlContent: `<html><head></head><body><p>Hello ${newUser.firstName},</p><p>We are thrilled to have you on board. Please use the OTP below to verify your account (valid for 10 minutes):</p><br><h3>${otp}</h3></body></html>`
    };

    await sendEmail(emailContent);

    return res.status(201).json({
      message: 'User created successfully. Please check your email for verification OTP',
      data: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        isVerified: newUser.isVerified
      }
      })

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

const getAllUsers = async (req, res) => {
    try {
        const users = await userModel.find();

        res.status(200).json({
            message: `All users found and the total is: ${users.length}`,
            data: users
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

const getOneUser = async(req, res) => {
    try {
        const { id } = req.params;
        const user = await userModel.findById(id).populate('posts');

        if(!user) {
            return res.status(404).json({
                message: 'User not found'
            })
        }
        res.status(200).json({
            message: `User found successfully`,
            data: user
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

const updateUser = async(req, res) => {
    try {
        const { id } = req.params
        const { fullName, email, gender, password, age } = req.body;

        const user = await userModel.findById(id)
        if(!user) {
            returnres.status(404).json({
                message: 'User not found'
            })
        } 

        
       
        if(email && email !== user.email){
            const emailExists = await userModel.findOne({email: email.toLowerCase()})
            if(emailExists){
                return res.status(404).json({
                    message: 'Email already exists'
                })
            }
        }

         const data = {
            fullName, 
            gender,
            email,
            password,
            age
        }

        const updatedUser = await userModel.findByIdAndUpdate(id, data, {new: true} );
        res.status(200).json({
            message: 'User updated successfuly',
            data: updatedUser
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

const login = async (req, res) => {
    try {
      const { email, password } = req.body;
  
      const user = await userModel.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(401).json({
          message: 'Invalid email or password'
        });
      }

      const isPasswordCorrect = await bcrypt.compare(password, user.password);
      if (!isPasswordCorrect) {
        return res.status(401).json({
          message: 'Invalid password'
        });
      }

      if (!user.isVerified) {
        return res.status(403).json({
          message: 'Email not verified, Please check your email for the verification OTP.'
        });
      }
  
      const token = jwt.sign(
        { id: user._id, email: user.email },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );
  
      return res.status(200).json({
        message: 'Login successful',
        token,
        data: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          isVerified: user.isVerified,
          isOnboarded: user.isOnboarded
        }
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message
      });
    }
  };

  exports.verifyEmail = async (req, res) => {
    try {
      const { email, otp } = req.body;
  
      const user = await userModel.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(404).json({
          message: 'User not found'
        });
      }
  
      if (user.isVerified) {
        return res.status(400).json({
          message: 'Email is already verified'
        });
      }
  
      if (user.otp !== otp) {
        return res.status(400).json({
          message: 'Invalid verification code'
        });
      }
  
      if (user.otpExpires < Date.now()) {
        return res.status(400).json({
          message: 'Verification code has expired. Please request a new one.'
        });
      }

      user.isVerified = true;
      user.otp = null;
      user.otpExpires = null;
  
      await user.save();
  
      return res.status(200).json({
        message: 'Email verified successfully',
        data: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          isVerified: user.isVerified
        }
      });
    } catch (error) {
      return res.status(500).json({
        message: error.message
      });
    }
  };

  exports.forgotPassword = async (req, res) => {
    try {
      const { email } = req.body;
  
      const user = await userModel.findOne({ email: email.toLowerCase() });

      if (!user) {
        return res.status(200).json({
          message: 'If an account with that email exists, a password reset OTP has been sent.'
        });
      }
  
      const otp = otp_generator.generate(6, {
        upperCaseAlphabets: false,
        lowerCaseAlphabets: false,
        specialChars: false
      });
  
      user.otp = otp;
      user.otpExpires = Date.now() + 10 * 60 * 1000;
      await user.save();
  
      const emailContent = {
        subject: 'Password Reset OTP',
        email: user.email,
        name: user.firstName,
        htmlContent: `<html><head></head><body><p>Hello ${user.firstName},</p><p>Your password reset was initialized. Below is your OTP (valid for 10 minutes). If you did not initiate this request, please disregard this email.</p><br><h3>${otp}</h3></body></html>`
      };
  
      await sendEmail(emailContent);
  
      return res.status(200).json({
        message: `Account with Email: ${email} does not exists`
      });

    } catch (error) {
      return res.status(500).json({
        message: error.message
      });
    }
  };


  exports.resetPassword = async (req, res) => {
    try {
      const { email, otp, newPassword } = req.body;

      const user = await userModel.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(400).json({
          message: `Account with Email: ${email} does not exists`
        });
      }

      if (user.otp !== otp) {
        return res.status(400).json({
          message: 'Invalid OTP code'
        });
      }
  
      if (user.otpExpires < Date.now()) {
        return res.status(400).json({
          message: 'OTP code has expired. Please request a new one.'
        });
      }
  
      const saltedRounds = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, saltedRounds);
      user.otp = null;
      user.otpExpires = null;
  
      await user.save();
  
      return res.status(200).json({
        message: 'Password reset successful. You can now log in with your new password.'
      });

    } catch (error) {
      return res.status(500).json({
        message: error.message
      });
    }
  };
const verifyEmail = async(req, res) => {
    try {
        const { email } = req.body
        const user = await userModel.findOne({ email: email.toLowerCase() })
        if( !user ) {
            return res.status(404).json({
                message: 'User not found'
            })
        }

        if (user.otp !== otp) {
            return res.status(400).json({
                message: 'Invalid OTP'
            })
        }

        user.isVerified = true;
        user.status = 'Active';
        user.otp = null

        // Save the changes to the Database
        await user.save()

        res.status(200).json({
            message: 'Account verified successfully',
            data: user
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

const forgotPassword = async(req, res) => {
    try {
        const { email } = req.body
        const user = userModel.findOne({ email: email.toLowercase() })
        if(!user){
            return res.status(404).json({
                message: 'User not found'
            })
        }

        const otp = otp_generator.generate(6, {upperCaseAlphabets: false, lowerCaseAlphabets: false, specialCharacters: false})

        const emailContent = {
            subject: 'Password Reset',
            email,
            name: user.fullName,
            htmlContent: 
                `<html><head></head><body><p>Hello ${newUser.fullName},</p>Your password reset was initailized, below is your OTP. If you did not initiate this request, Please disregard this email. <br> ${otp} </p></body></html>`
            
        }

        user.otp = otp;
        await sendEmail(emailContent)
        await user.save()

        res.status(200).json({
            message: 'Forgot password is successful'
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

const resetPassword = async(req, res) => {
    try {
        const { email, otp, newPassword, confirmPassword } = req.body;
        const user = userModel.findone({ email: email.toLowerCase()})
        if(user == null){
            return res.status(404).json({
                message: 'User not found'
            })
        }

        if(user.otp !== otp){
            return res.status(401).json({
                message: 'Invalid OTP'
            })
        }
        
        if(newPassword !== confirmPassword){
            return res.status(400).json({
                message: 'Confirm Password does not match'
            })
        }

        const saltedRounds = await bcrypt.genSalt(10)
        const hashedPassword = await bcrypt.hash(newPassword, saltedRounds)
        user.password = hashedPassword
        user.otp = null
        await user.save()

        res.status(200).json({
            message: 'Password Reset Successfully'
        })
    } catch (error) {
        res.status(500).json({
            message: error.message
        })
    }
}

module.exports = {
    register,
    getAllUsers,
    getOneUser,
    updateUser,
    login,
    verifyEmail,
    forgotPassword,
    resetPassword
}