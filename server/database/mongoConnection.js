import 'dotenv/config';
import { MongoClient } from 'mongodb';

const mongoUri = process.env.MONGODB_URI;
const mongoDatabase = process.env.MONGODB_DATABASE;

if (!mongoUri || !mongoUri.trim()) {
    throw new Error('MONGODB_URI must be configured');
}

if (!mongoDatabase || !mongoDatabase.trim()) {
    throw new Error('MONGODB_DATABASE must be configured');
}

const mongoClient = new MongoClient(mongoUri);

await mongoClient.connect();

export default mongoClient;
