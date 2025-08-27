/**
 * @todo this file must be divided into 2 files [one for auth services and the other for account services]
 *  Auth services : SignUpService , SignInService , ConfirmEmailService , authServiceWithGmail , LogoutService , RefreshTokenService
 *  Account services : UpdateAccountService , DeleteAccountService , ListUsersService  , UploadProfileService
 */

import { compareSync, hashSync } from "bcrypt"
import fs from "node:fs"
import mongoose from "mongoose"
import { OAuth2Client} from 'google-auth-library'
import { v4 as uuidv4 } from "uuid"
import { customAlphabet } from "nanoid"

import User from "../../../DB/Models/user.model.js"
import { asymmetricDecryption, asymmetricEncryption, encrypt } from "../../../Utils/encryption.utils.js"
import { emitter } from "../../../Utils/send-email.utils.js"
import { generateToken } from "../../../Utils/tokens.utils.js"
import BlackListedTokens from "../../../DB/Models/black-listed-tokens.model.js"
import Messages from "../../../DB/Models/messages.model.js"
import { ProvidersEnum } from "../../../Common/enums/user.enum.js"
import { CleanupFolderFromCloudinary, DeleteFileFromCloudinary, DeleteFilesUsingPublicIds, DeleteFolderFromCloudinary, UploadFileOnCloudinary } from "../../../Common/Services/cloudinary.service.js"
import { decrypt } from "dotenv"

const uniqueString = customAlphabet('12334456', 5)

export const SignUpService = async (req,res) => {

    const {firstName , lastName , email , password , age  , gender, phoneNumber} = req.body


    const isEmailExist = await User.findOne({email , provider:ProvidersEnum.LOCAL})
    if(isEmailExist){
        return res.status(400).json({message:"Email already exists"})
    }
    
    // hash for password 
    const hashedPassword =  hashSync(password , +process.env.SALT_ROUNDS) 

    // generate otp
    const otp = uniqueString()

    // encrypt phoneNumber
    // const encryptedPhoneNumber = asymmetricEncryption(phoneNumber)
    const encryptedPhoneNumber = encrypt(phoneNumber)
    
    // Create new user in db
    const user = await User.create(
        {
            firstName,
            lastName, 
            email, 
            password:hashedPassword, 
            age, 
            gender, 
            phoneNumber:encryptedPhoneNumber,
            otps : { confirmation: hashSync( otp , parseInt(process.env.SALT_ROUNDS)) }
        });

    // emit event to send email with the user otp
    emitter.emit('sendEmail' , {
        to:user.email,
        subject:"Confirm your email",
        content:`<h1>Your OTP is ${otp}</h1>`
    })
    return res.status(201).json({message:"User created successfully , check your email for the confirmation otp"})
}

export const ConfirmEmailService = async(req,res,next)=>{
        const {email , otp}= req.body
        
        const user = await User.findOne({email , provider:ProvidersEnum.LOCAL , $or:[{isConfirmed:false},{otps:{confirmation:{$exists:false}}}]})
        if(!user){
            // return res.status(400).json({message:'User not found or already confirmed'})
            return next( new Error ('User not found or already confirmed', {cause:400})) 
        }
        const isOtpMatched = compareSync(otp , user.otps?.confirmation)
        if(!isOtpMatched){
            return res.status(400).json({message:'Invalid OTP'})
        }

        user.isConfirmed = true
        user.otps.confirmation = undefined

        await user.save()
        res.status(200).json({message:"Your email is confirmed successfully please login"})
}

export const SignInService = async (req,res) => {
        const {email , password } = req.body 
         
        const user  = await User.findOne({ email , provider:ProvidersEnum.LOCAL })
        if(!user){
            return res.status(404).json({message:"Invalid email or password"})
        }

        const isPasswordMatch = compareSync(password,user.password)
        if(!isPasswordMatch){
            return res.status(404).json({message:"Invalid email or password"})
        }
        // Generate token for the loggedIn User
        const accesstoken = generateToken(
            { _id: user._id , email:user.email},
            process.env.JWT_ACCESS_SECRET,
            {
                expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
                jwtid:uuidv4() // will use it to revoke the token
            }
        )

        const refreshToken = generateToken(
            { _id: user._id , email:user.email},
            process.env.JWT_REFRESH_SECRET,
            {
                expiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
                jwtid:uuidv4() // will use it to revoke the token
            }
        )
        return res.status(200).json({message:"User signed in successfully" , accesstoken, refreshToken })
}

export const UpdateAccountService = async (req,res) => {
           
    const {_id} = req.loggedInUser
    const {firstName , lastName , email  , age  , gender} = req.body

    // find user by userId
    const user = await User.findByIdAndUpdate(
    _id,
        {firstName , lastName , email  , age  , gender},
        {new:true}
    )
    if(!user){
        return res.status(404).json({message:"User not found"})
    }

    return res.status(200).json({message:"User updated successfully"})
} 

export const DeleteAccountService = async (req,res) => {
    const  {user:{_id}} = req.loggedInUser  

    // start session
    const session = await mongoose.startSession()
    req.session = session
    // start transaction
    session.startTransaction()

    const deletedUser = await User.findByIdAndDelete(_id, {session})                
    if(!deletedUser){
        return res.status(404).json({message:"User not found"})
    }
    
    // we should use one of them not the both

    // unlink profile picture if it uploaded locally    
    fs.unlinkSync(deletedUser.profilePicture)

    // delete by public id if it uploaded on cloudinary
    await DeleteFileFromCloudinary(deletedUser.profilePicture.public_id)  

    // delete user messages
    await Messages.deleteMany({receiverId:_id},{session})

    // commit transaction
    await session.commitTransaction()
    // end session
    session.endSession()
    console.log(`The transaction is commited`);

    return res.status(200).json({message:"User deleted successfully" , deletedUser})

}

export const ListUsersService = async (req,res)=>{
    let users = await User.find().populate('Messages')
    // decrypt phoneNumber
    users.forEach(user => {
        user.phoneNumber ?? decrypt(user.phoneNumber) 
    })
    res.status(200).json({users})
}

export const LogoutService = async(req,res)=>{
    const {token:{tokenId , expiredAt}}  = req.loggedInUser // Access token data
    const {jti:refreshTokenJti , exp:refreshTokenExp} = req.refreshToken

    await BlackListedTokens.insertMany([
        {
            tokenId,
            expiredAt
        },
        {
            tokenId:refreshTokenJti,
            expiredAt:refreshTokenExp
        }
    ])  
    res.status(200).json({message:"User logged out successfully"})
}

// Refresh Token
export const RefreshTokenService = async(req,res)=>{
    const {_id , email }  = req.refreshToken

    const accessToken = generateToken({
        payload:{
            _id,
            email 
        },
        signature:process.env.JWT_ACCESS_SECRET,
        options:{
            expiresIn: parseInt(process.env.JWT_ACCESS_EXPIRATION),
            jwtid:v4()
        }
    })

    res.status(200).json({message:"User refreshed successfully" , accessToken})
    
}



// Auth with google
export const authServiceWithGmail = async (req,res)=>{

    const {idToken} = req.body

    // verify the id token
    const client = new OAuth2Client();
    const ticket = await client.verifyIdToken({
        idToken,
        audience: process.env.WEB_CLIENT_ID, 
    });
    const {email , given_name , family_name , email_verified , sub} = ticket.getPayload();

    // check if email is verified
    if(!email_verified) {
        return res.status(400).json({message:"Email is not verified"})
    }

    // check if user exist or not using google sub [the unique id for google user]
    const isUserExist = await User.findOne({googleSub:sub , provider:ProvidersEnum.GOOGLE})
    let newUser ; 
    // if user not exist create new user
    if(!isUserExist){
        newUser =  await User.create({
            firstName:given_name,
            lastName:family_name || ' ',
            email,
            provider:ProvidersEnum.GOOGLE,
            isConfirmed:true,
            password:hashSync(uniqueString() , +process.env.SALT_ROUNDS),
            googleSub:sub
        })
    }else{
        // if user exist update the user data 
        newUser = isUserExist
        isUserExist.email = email
        isUserExist.firstName = given_name
        isUserExist.lastName = family_name || ' '
        await isUserExist.save()
    }

    // Generate token for the loggedIn User
    const accesstoken = generateToken(
        { _id: newUser._id , email:newUser.email},
        process.env.JWT_ACCESS_SECRET,
        {
            expiresIn: process.env.JWT_ACCESS_EXPIRES_IN,
            jwtid:uuidv4() // will use it to revoke the token
        }
    )

    const refreshToken = generateToken(
        { _id: newUser._id , email:newUser.email},
        process.env.JWT_REFRESH_SECRET,
        {
            expiresIn: process.env.JWT_REFRESH_EXPIRES_IN,
            jwtid:uuidv4() // will use it to revoke the token
        }
    )

    res.status(200).json({message:"User signed up successfully" , tokens:{accesstoken , refreshToken}})
}

// Upload profile picture on cloudinary
export const UploadProfileService  = async (req , res ) =>{

    const { user : {_id}} = req.loggedInUser
    const { path } = req.file

    const {secure_url , public_id}  = await UploadFileOnCloudinary(
        path,
        {
            folder: 'Sarahah_App_Wednesday/Users/Profiles', resource_type: 'image',
        })

    const user  = await User.findByIdAndUpdate(_id,
        {
            profilePicture:{
                secure_url,
                public_id
            }
        },
        {
            new:true
        }
    )
    return res.status(200).json({message:"Profile uploaded successfully" , user})
}


//======================= Just for testing the delete folder function ==============================//
export const deleteFromCloudinaryService = async (req,res)=>{
    const {folder_name} = req.body
    const result = await DeleteFolderFromCloudinary(folder_name)
    return res.status(200).json({message:"File deleted successfully" , result})
}


export const updatePassword = async (req,res)=>{
    
    return res.status(200).json({message:"Password updated successfully" })
}


export const forgetPassword = async (req,res)=>{
    
    return res.status(200).json({message:"Password updated successfully" })
}
