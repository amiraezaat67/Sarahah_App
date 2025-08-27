import BlackListedTokens from "../DB/Models/black-listed-tokens.model.js"
import { verifyToken } from "../Utils/tokens.utils.js"



export const verifyRefreshTokenMiddleware = async (req,res,next)=>{
    const {refrestoken} = req.headers

    const data  = verifyToken(refrestoken , process.env.JWT_REFRESH_SECRET)
    if(!data._id) return res.status(400).json({message:"Invalid token payload"})


    // check if token is revoked
    const isTokenRevoked = await BlackListedTokens.findOne({tokenId: data.jti})
    if(isTokenRevoked) return res.status(400).json({message:"Token is revoked"})

    req.refreshToken = data
    next()
}