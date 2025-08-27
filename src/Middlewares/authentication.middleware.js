import BlackListedTokens from "../DB/Models/black-listed-tokens.model.js"
import User from "../DB/Models/user.model.js"
import { verifyToken } from "../Utils/tokens.utils.js"


export const authenticationMiddleware = async (req,res,next) => {

    const { authorization: accesstoken } = req.headers
    if(!accesstoken) return res.status(400).json({message:"Please provide an access token"})

    // check if token startsWith Bearer    
    const  [prefix , token]  = accesstoken.split(' ')
    if(prefix !== process.env.JWT_PREFIX) return res.status(400).json({message:"Invalid token"})

    // verify the token
    const decodedData = verifyToken(token,process.env.JWT_ACCESS_SECRET)
    if(!decodedData.jti){
        return res.status(401).json({message:"Invalid token"})
    }

    // check if token in black listed
    const blackListedToken = await BlackListedTokens.findOne({tokenId:decodedData.jti})
    if(blackListedToken){
        return res.status(401).json({message:"Token is blacklisted"})
    }

    // get user data from db
    const user  =  await User.findById(decodedData._id , '-password -__v').lean()
    if(!user){
        return res.status(404).json({message:"User not found"})
    }
    
    req.loggedInUser = {user , token:{tokenId:decodedData.jti , expirationDate:decodedData.exp}}

    next()
}
