import nodemailer from 'nodemailer'

export const sendEmail = async (
    {
        to,
        cc ,
        subject,
        content,
        attachments = []
    }
)=>{

    const transpoter = nodemailer.createTransport({
        host:'smtp.gmail.com',
        port:465,
        secure:true,
        service:'gmail',
        auth:{
            user:process.env.USER_EMAIL,
            pass:process.env.USER_PASSWORD
        },
        // tls:{
        //    rejectUnauthorized:false
        // }
    })

    const info = await transpoter.sendMail({
        from: `No-reply <${process.env.USER_EMAIL}>`,
        to,
        cc,
        subject,
        html:content,
        attachments
    })
    return info
}


import { EventEmitter } from "node:events";
export const emitter = new EventEmitter()

emitter.on('sendEmail' , (args)=>{
    console.log(`The sending Email event is started`);
    sendEmail(args)
})