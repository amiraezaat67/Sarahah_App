
/**
 * @todo this file must be divided into 2 controllers [ one for auth controllers and the other for account controllers]
 * the Auth controllers : SignUpController , SignInController , ConfirmEmailController , LogoutController , RefreshTokenController , AuthGmailController
 * the Account controllers : UpdateAccountController , DeleteAccountController , ListUsersController , UploadProfileController
 */

import { Router } from "express";
import * as userServices from "./Services/user.service.js";
/**
 * @todo we need to collect all exported middlewares into 1 file [index.middleware.js] and import from it to avoid these multiple imports
 */
import { authenticationMiddleware } from "../../Middlewares/authentication.middleware.js";
import { authorizationMiddleware } from "../../Middlewares/authorization.middleware.js";
import { validationMiddleware } from "../../Middlewares/validation.middleware.js";
import { hostUpload, localUpload } from "../../Middlewares/multer.middleware.js";
import { verifyRefreshTokenMiddleware } from "../../Middlewares/verify-refresh-token.middleware.js";

import { SignUpSchema } from "../../Validators/Schemas/user.schema.js";
import { Privillages } from "../../Common/enums/user.enum.js";
const router = Router();


// Authentication  Routes
router.post('/register' , validationMiddleware(SignUpSchema) , userServices.SignUpService)
router.post('/signin' , userServices.SignInService)
router.put('/confirm', userServices.ConfirmEmailService)
router.post('/logout',authenticationMiddleware,verifyRefreshTokenMiddleware,userServices.LogoutService)
router.post('/refresh-token',verifyRefreshTokenMiddleware,userServices.RefreshTokenService)
router.post('/auth-gmail'  , userServices.authServiceWithGmail)


// Account  Routes
router.put('/update' , authenticationMiddleware , userServices.UpdateAccountService)
router.delete('/delete' , authenticationMiddleware, userServices.DeleteAccountService)
// ===== we create the 2 apis jsut for testing but in the real world we only use one api 
router.post('/upload-profile-host' ,
     authenticationMiddleware,
     hostUpload().single('profile'), 
     userServices.UploadProfileService
)
router.post('/upload-profile-local' ,
    authenticationMiddleware,
    localUpload({
        limits:{
            fileSize:1024 * 1024 * 5, // 5MB
        },
        folderPath:'Users/Profiles'
    }).single('profile'), 
    userServices.UploadProfileService
)
// this api for only testing the delete from cloudinary options
router.delete('/delete-profile' , userServices.deleteFromCloudinaryService)


// Admin Routes
router.get('/list',
    authenticationMiddleware,
    authorizationMiddleware(Privillages.ADMINS) , 
    userServices.ListUsersService
)

router.put('/update-password' , userServices.updatePassword)


export default router;
