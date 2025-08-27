
export const authorizationMiddleware = (allowedRoles)=>{
    return (req,res,next)=>{
        if(!req.loggedInUser){
            return res.status(401).json({message:"Please Login First "})
        }
        const { user : {role} }= req.loggedInUser 

        if(allowedRoles.includes(role)) return next()

       return res.status(401).json({message:"Unauthorized"})
    }
}



/**
 * validation middleware
 *  schema - JOI
 *  req
 */