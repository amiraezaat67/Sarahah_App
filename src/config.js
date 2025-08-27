import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(`.${process.env.NODE_ENV}.env`)  });