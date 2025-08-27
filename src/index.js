import './config.js'
// Dependencies
import express from "express";
import cors from 'cors'
import helmet from 'helmet';
// Modules
import userRouter from "./Modules/Users/user.controller.js";
import messageRouter from "./Modules/Messages/message.controller.js";
// DB
import dbConnection from "./DB/db.connection.js";
// Middlewares
import { limiter } from './Middlewares/rate-limiter.middleware.js';

const app = express();


app.get('/' , (req,res)=>{
  res.send('Congratulations🎊! You have successfully connected to the server')
})

// Parsing middleware
app.use(express.json());
// serve static files like uploaded files
app.use('/uploads' , express.static('uploads'))

// prepare some cors options
const whitelist = process.env.WHITE_LISTED_ORIGINS
const corsOptions = {
  origin: function (origin, callback) {
    console.log('The current origin is '  , origin);
    
    if (whitelist.includes(origin) || origin == undefined) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  }
}

// Use some security middlewares
app.use(cors(corsOptions))
app.use(limiter)
app.use(helmet())


// Handle routes
app.use("/api/users", userRouter);
app.use("/api/messages", messageRouter);


// database
dbConnection();

// Error handling middleware
app.use(async(err, req, res, next) => {
  console.log(err);    
  if(req.session && req.session.inTransaction()){
    // abort transaction
    await req.session.abortTransaction()
    // end session
    req.session.endSession()
    console.log(`The transaction is aborted`);
  }
  res.status(err.cause || 500).json({message:'something broke!!', err:err.message , stack: err.stack})
});

// Not found middleware
app.use((req, res) => {
    res.status(404).send("Not Found");
});

app.listen(process.env.PORT, () => {
    console.log("Server is running on port "  + process.env.PORT);
});

