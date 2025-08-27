import {v2 as cloudinaryV2} from 'cloudinary'

// Set the cloudinary configuration
cloudinaryV2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
})


/**
 * 
 * @param {string} file - path to the file that we want to upload
 * @param {Object} options - options for the upload based on cloudinary documentation
 * @returns  the result after uploading
 */
export const UploadFileOnCloudinary = async (file, options) => {
   const result  = await cloudinaryV2.uploader.upload(file , options)
   return result
}

/**
 * 
 * @param {Array} files - array of paths to the files that we want to upload
    * @example:
    * const files = ['path/to/file1', 'path/to/file2']
 * @param {Object} options - options for the upload based on cloudinary documentation
 * @returns  the result after uploading
 * @todo for best performance we can use Promise.all instead of for-of loop
 */
export const UploadManyFilesOnCloudinary = async (files, options) => {
    const result = []
    // For-of Loop Way
    for (const file of files) {
         const {secure_url , public_id} = await UploadFileOnCloudinary(file, options)
         result.push( {secure_url , public_id})
    }

    // Promise.all Way
    // const result = await Promise.all(files.map(file => UploadFileOnCloudinary(file, options)))
    return result
}

/**
 * 
 * @param {string} public_id - public id of the file that we want to delete from cloudinary
 * @returns  the result after deleting
 */
export const DeleteFileFromCloudinary = async (public_id) => {
    const result  = await cloudinaryV2.uploader.destroy(public_id)
    return result
}

/**
 * 
 * @param {Array} public_ids - array of public ids of the files that we want to delete from cloudinary
    * @example:
    * const public_ids = ['public_id1', 'public_id2']
 * @returns  the result after deleting
 */
export const DeleteFilesUsingPublicIds = async (public_ids) => {
    const result  = await cloudinaryV2.api.delete_resources(public_ids)
    return result
}

/**
 * 
 * @param {string} folder_name - name of the folder that we want to clean it up from cloudinary
    * @example:
    * const folder_name = 'Sarahah_App_Wednesday/Users/Profiles'
 * @returns  the result after deleting all files from the folder
 */
export const CleanupFolderFromCloudinary = async (folder_name) => {
    const result  = await cloudinaryV2.api.delete_resources_by_prefix(folder_name)
    return result
}

/**
 * 
 * @param {string} folder_name - name of the folder that we want to delete from cloudinary
    * @example:
    * const folder_name = 'Sarahah_App_Wednesday/Users/Profiles'
 * @returns  the result after deleting the folder
 * @description: this function will delete all the folder's files and then delete the folder
 */
export const DeleteFolderFromCloudinary = async (folder_name) => {
    await CleanupFolderFromCloudinary(folder_name)
    const result  = await cloudinaryV2.api.delete_folder(folder_name)
    return result
}