import multer from "multer";
import fs from "node:fs"

import { allowedFileExtensions, fileTypes } from "../Common/constants/files.constants.js";


// function to check if the folder exists or not and create it if not
function checkOrCreateFolder(folderPath){
    console.log(`The folder path is ${folderPath}`);
    
    if(!fs.existsSync(folderPath)){
        fs.mkdirSync(folderPath ,{recursive:true})
    }
}

// Upload locally
export const localUpload = ({ folderPath ='samples', limits = {} }={})=>{
    
    // Specify storage engine
    const storage = multer.diskStorage({
        destination: (req,file , cb)=>{
            const fileDir = `uploads/${folderPath}`
            checkOrCreateFolder(fileDir)
            cb(null , fileDir)
        },
        filename: (req,file , cb)=>{
            console.log( `file info before uploading` , file);

            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
            cb(null , `${uniqueSuffix}__${file.originalname}`)
        }
    })


    // Specify file filter
    const fileFilter = (req , file , cb) =>{

        const fileKey = file.mimetype.split('/')[0].toUpperCase()
        const fileType = fileTypes[fileKey]
        
        if(!fileType) return cb(new Error('Invalid file type') , false)
        
        const fileExtension = file.mimetype.split('/')[1]        
        if(!allowedFileExtensions[fileType].includes(fileExtension)) return cb(new Error('Invalid file extension') , false)

        return cb(null , true)
    }

    // Specify multer options
    return multer({ 
            limits, 
            fileFilter,
            storage
        })
}


// Upload Host - use this to only parse the file and then upload it to any host like [cloudinary - aws s3]
export const hostUpload = ({limits = {}}={})=>{
    
    const storage = multer.diskStorage({
        filename: (req,file , cb)=>{
            console.log( `file info before uploading` , file);

            const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
            cb(null , `${uniqueSuffix}__${file.originalname}`)
        }
    })

    const fileFilter = (req , file , cb) =>{

        const fileKey = file.mimetype.split('/')[0].toUpperCase()
        const fileType = fileTypes[fileKey]
        
        if(!fileType) return cb(new Error('Invalid file type') , false)
        
        const fileExtension = file.mimetype.split('/')[1]        
        if(!allowedFileExtensions[fileType].includes(fileExtension)) return cb(new Error('Invalid file extension') , false)

        return cb(null , true)
    }

    return multer({ 
            limits, 
            fileFilter,
            storage
        })
}