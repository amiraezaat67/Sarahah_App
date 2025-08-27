import mongoose  from "mongoose";
import { GenderEum, ProvidersEnum, RolesEnum } from "../../Common/enums/user.enum.js";

const userSchema =  mongoose.Schema({
    firstName:{
        type:String,
        required:true, 
        minLength:[3,"First Name must be at least 3 characters long"], 
        maxLength:20,
        lowercase:true,
        trim:true 
    },
    lastName:{
        type:String,
        required:true, 
        lowercase:true
    },
    age:{
        type:Number,
        min:[18,"Age must be at least 18 years old"],
        max:[100,"Age must be at most 100 years old"],
        index:{
            name:'idx_age'
        } // path level
    },
    gender:{
        type:String,
        enum:Object.values(GenderEum),
        default:GenderEum.MALE
    },
    email:{
        type:String,
        required:true,
        index:{
            unique:true,
            name:'idx_email_unique'
        }
    },
    password:{
        type:String,
        required:true,
    },
    phoneNumber:{
        type:String,
    },
    otps:{
        confirmation:String,
        resetPassword:String
    },
    isConfirmed:{
        type:Boolean,
        default:false
    },
    role:{
        type:String,
        enum:Object.values(RolesEnum),
        default:RolesEnum.USER
    },
    provider:{
        type:String,
        enum:Object.values(ProvidersEnum),
        default:ProvidersEnum.LOCAL
    },
    googleSub:String,
    profilePicture:{
        secure_url:String,
        public_id:String
    }
},{
    timestamps:true,
    toJSON:{
        virtuals:true
    },
    toObject:{
        virtuals:true
    },
    virtuals:{
        fullName:{
            get(){                
             return `${this.firstName} ${this.lastName}`
            }
        }
    },
    methods:{
        getFullName(){
            return `${this.firstName} ${this.lastName}`
        },
        getDoubleAge(){
            return this.age * 2
        }
    }
});

// Schema level
// Compound index
userSchema.index({firstName:1 ,  lastName:1},{name:'idx_first_last_unique' , unique:true})


userSchema.virtual("Messages" , {
    ref:"Messages",
    localField:"_id",
    foreignField:"receiverId"
})

const User = mongoose.model("User" ,  userSchema)
export default User
