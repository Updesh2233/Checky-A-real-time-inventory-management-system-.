const mongoose = require("mongoose");

const connectMongo = async () => {
    const mongoUrl = process.env.MONGO_URL;
    if (!mongoUrl) {
        throw new Error("MONGO_URL is not set. Add it to Backend/.env before starting the API.");
    }

    await mongoose.connect(mongoUrl);
    return mongoose.connection;
};

module.exports = connectMongo;